import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authApi } from '../api/auth.api';
import { cookieHelper } from '../utils/cookie';
import ForcedPasswordChangeModal from '../components/common/ForcedPasswordChangeModal';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Read cached session ONCE on mount (cookieHelper.get parses JSON into a new object every call,
  // which previously caused an infinite /api/auth/me fetch loop when placed in useCallback deps!)
  const initialCacheRef = useRef(undefined);
  if (initialCacheRef.current === undefined) {
    initialCacheRef.current = typeof window !== 'undefined' ? cookieHelper.get('asher_session') : null;
  }
  const hasCachedSessionRef = useRef(Boolean(initialCacheRef.current));
  const hasToken = typeof window !== 'undefined' && Boolean(cookieHelper.get('asher_logged_in'));

  const [user, setUser] = useState(() => (initialCacheRef.current?.role ? { role: initialCacheRef.current.role, mustChangePassword: Boolean(initialCacheRef.current.mustChangePassword) } : null));
  const [profile, setProfile] = useState(null);
  // If guest (no cookie), loading is immediately false (0ms!).
  // If cached session exists, loading is immediately false (instant render!).
  // Only show loading spinner if user claims to have token but we don't have cached data yet.
  const [loading, setLoading] = useState(() => Boolean(hasToken && !initialCacheRef.current));

  const fetchCurrentUser = useCallback(async (isSilent = false) => {
    const isLoggedInCookie = typeof window !== 'undefined' ? cookieHelper.get('asher_logged_in') : null;

    // Fast exit for guests: don't make blocking network calls
    if (!isLoggedInCookie) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      cookieHelper.remove('asher_session');
      cookieHelper.remove('asher_logged_in');
      try { localStorage.removeItem('asher_token'); } catch {}
      return;
    }

    if (!isSilent && !hasCachedSessionRef.current) {
      setLoading(true);
    }

    try {
      const res = await authApi.getMe();
      if (res.data?.success) {
        const freshUser = res.data.data.user;
        const freshProfile = res.data.data.profile;
        setUser(freshUser);
        setProfile(freshProfile);
        hasCachedSessionRef.current = true;
        // Save minimal non-sensitive session data (7 days) for instant subsequent loads
        cookieHelper.set('asher_session', { role: freshUser.role, mustChangePassword: Boolean(freshUser.mustChangePassword) }, 7);
        cookieHelper.set('asher_logged_in', '1', 7);
      } else {
        setUser(null);
        setProfile(null);
        hasCachedSessionRef.current = false;
        cookieHelper.remove('asher_session');
        cookieHelper.remove('asher_logged_in');
        try { localStorage.removeItem('token'); } catch {}
      }
    } catch (err) {
      // If server explicitly rejects (401/403), invalidate cached session
      if (err.response?.status === 401 || err.response?.status === 403) {
        try { localStorage.removeItem('asher_token'); } catch {}
        cookieHelper.remove('asher_session');
        cookieHelper.remove('asher_logged_in');
        hasCachedSessionRef.current = false;
        setUser(null);
        setProfile(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Run validation ONCE on mount (Stale-While-Revalidate if cached, normal if uncached)
    fetchCurrentUser(hasCachedSessionRef.current);
  }, [fetchCurrentUser]);

  // Silently re-sync auth/profile when tab regains focus so admin changes
  // (plan upgrades, renewals, blocks, password resets) apply immediately without relogin.
  useEffect(() => {
    let lastSync = Date.now();
    const syncIfStale = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      if (!cookieHelper.get('asher_logged_in')) return;
      const now = Date.now();
      if (now - lastSync < 15000) return;
      lastSync = now;
      fetchCurrentUser(true);
    };
    window.addEventListener('focus', syncIfStale);
    document.addEventListener('visibilitychange', syncIfStale);
    return () => {
      window.removeEventListener('focus', syncIfStale);
      document.removeEventListener('visibilitychange', syncIfStale);
    };
  }, [fetchCurrentUser]);

  const login = async (credential, password) => {
    const res = await authApi.login(credential, password);
    if (res.data?.success) {
      const loggedUser = res.data.data.user;
      const loggedProfile = res.data.data.profile;
      const token = res.data.data.token;
      // Persist JWT in localStorage for Authorization header injection (bypasses cross-site cookie blocking)
      try { if (token) localStorage.setItem('asher_token', token); } catch {}
      setUser(loggedUser);
      setProfile(loggedProfile);
      // Persist minimal role/flags in cookie for instant load on refresh
      cookieHelper.set('asher_session', { role: loggedUser.role, mustChangePassword: Boolean(loggedUser.mustChangePassword) }, 7);
      cookieHelper.set('asher_logged_in', '1', 7);
      return res.data.data;
    }
    throw new Error(res.data?.message || 'Login failed');
  };

  const registerCandidate = async (formData) => {
    const res = await authApi.registerCandidate(formData);
    if (res.data?.success) {
      const newUser = res.data.data.user;
      const newProfile = res.data.data.candidate;
      const token = res.data.data.token;
      try { if (token) localStorage.setItem('asher_token', token); } catch {}
      setUser(newUser);
      setProfile(newProfile);
      cookieHelper.set('asher_session', { role: newUser.role, mustChangePassword: Boolean(newUser.mustChangePassword) }, 7);
      cookieHelper.set('asher_logged_in', '1', 7);
      return res.data.data;
    }
    throw new Error(res.data?.message || 'Registration failed');
  };

  const registerCompany = async (formData) => {
    const res = await authApi.registerCompany(formData);
    if (res.data?.success) {
      const newUser = res.data.data.user;
      const newProfile = res.data.data.company;
      const token = res.data.data.token;
      try { if (token) localStorage.setItem('asher_token', token); } catch {}
      setUser(newUser);
      setProfile(newProfile);
      cookieHelper.set('asher_session', { role: newUser.role, mustChangePassword: Boolean(newUser.mustChangePassword) }, 7);
      cookieHelper.set('asher_logged_in', '1', 7);
      return res.data.data;
    }
    throw new Error(res.data?.message || 'Registration failed');
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (e) {
      console.warn('Logout error:', e);
    } finally {
      try { localStorage.removeItem('asher_token'); } catch {}
      cookieHelper.remove('asher_session');
      cookieHelper.remove('asher_logged_in');
      hasCachedSessionRef.current = false;
      setUser(null);
      setProfile(null);
    }
  };

  const refreshProfile = async () => {
    return fetchCurrentUser();
  };

  const value = {
    user,
    profile,
    loading,
    role: user?.role || null,
    isAuthenticated: !!user,
    login,
    registerCandidate,
    registerCompany,
    logout,
    refreshProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      {user?.mustChangePassword && <ForcedPasswordChangeModal />}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
