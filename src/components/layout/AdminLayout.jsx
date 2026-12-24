import React, { useState, useEffect, useRef, useMemo } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  Bell,
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileCheck,
  FileText,
  Globe,
  Layers,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Shield,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Users,
  X
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { adminApi } from '../../api/admin.api'
import { adminNotificationApi } from '../../api/adminNotification.api'
import AdminCommandPalette from '../admin/AdminCommandPalette'

const SIDEBAR_STORAGE_KEY = 'asher_admin_sidebar_collapsed'

/**
 * Smart Super Admin Ecosystem Shell:
 * - Collapsible RTL-aware Sidebar with grouped hubs & live badges
 * - Smart Top Bar with dynamic breadcrumbs, Ctrl+K Command Palette trigger, alerts bell
 * - Responsive Mobile Drawer
 * - Renders exact untouched Platinum search/cart/browse pages seamlessly
 */
export default function AdminLayout({ children }) {
  const { user, logout } = useAuth()
  const { lang, toggleLang, isRtl } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1'
    } catch {
      return false
    }
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [badges, setBadges] = useState({
    unreadNotifications: 0,
    pendingCompanies: 0,
    pendingReports: 0,
    pendingRecommendations: 0
  })
  const lastBadgeFetchRef = useRef(0)

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0')
      } catch {}
      return next
    })
  }

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Fetch live ecosystem badge counts (throttled to every 20s)
  useEffect(() => {
    const now = Date.now()
    if (now - lastBadgeFetchRef.current < 20000) return
    lastBadgeFetchRef.current = now

    Promise.allSettled([
      adminNotificationApi.getBadgeCounts(),
      adminApi.getDashboard()
    ]).then(([notifRes, dashRes]) => {
      const unread = notifRes.status === 'fulfilled' ? (notifRes.value.data?.data?.unreadCount || 0) : null
      const dash = dashRes.status === 'fulfilled' ? dashRes.value.data?.data : null
      setBadges((prev) => ({
        unreadNotifications: unread !== null ? unread : (dash?.unreadNotifications ?? prev.unreadNotifications),
        pendingCompanies: dash?.pendingCompanies ?? prev.pendingCompanies,
        pendingReports: dash?.pendingReports ?? prev.pendingReports,
        pendingRecommendations: dash?.pendingRecommendations ?? prev.pendingRecommendations
      }))
    })
  }, [location.pathname])

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const navGroups = useMemo(() => [
    {
      id: 'overview',
      title: isRtl ? 'نظرة عامة' : 'Overview',
      items: [
        { to: '/admin/dashboard', label: isRtl ? 'لوحة التحكم' : 'Dashboard', icon: LayoutDashboard, exact: true }
      ]
    },
    {
      id: 'search',
      title: isRtl ? 'البحث والتوظيف (Platinum)' : 'Search (Platinum)',
      items: [
        { to: '/admin/search', label: isRtl ? 'البحث عن مرشحين' : 'Search Candidates', icon: Search, exact: true },
        { to: '/admin/cart', label: isRtl ? 'سلة المرشحين' : 'Candidate Cart', icon: ShoppingCart, exact: true },
        { to: '/admin/browse', label: isRtl ? 'تصفح VIP' : 'VIP Browse', icon: Sparkles, exact: true }
      ]
    },
    {
      id: 'data',
      title: isRtl ? 'إدارة البيانات' : 'Core Data',
      items: [
        { to: '/admin/candidates', label: isRtl ? 'المرشحون' : 'Candidates', icon: Users },
        { to: '/admin/companies', label: isRtl ? 'الشركات والمصانع' : 'Companies', icon: Building2, badge: badges.pendingCompanies },
        { to: '/admin/jobs', label: isRtl ? 'الوظائف والمراجعة' : 'Jobs & Catalog', icon: Briefcase },
        { to: '/admin/categories', label: isRtl ? 'القطاعات الوظيفية' : 'Categories', icon: Layers }
      ]
    },
    {
      id: 'ops',
      title: isRtl ? 'العمليات والتدقيق' : 'Operations & Audit',
      items: [
        { to: '/admin/sales', label: isRtl ? 'فرق المبيعات والعمولات' : 'Sales Teams', icon: TrendingUp },
        { to: '/admin/job-links', label: isRtl ? 'روابط واتساب الذكية' : 'WhatsApp Links', icon: Link2 },
        { to: '/admin/recommendations', label: isRtl ? 'طلبات الترشيح' : 'Nominations', icon: FileCheck, badge: badges.pendingRecommendations },
        { to: '/admin/notifications', label: isRtl ? 'الإشعارات والتدقيق' : 'Notifications', icon: Bell, badge: badges.unreadNotifications },
        { to: '/admin/recruitment-requests', label: isRtl ? 'طلبات التوظيف' : 'Requests', icon: FileText },
        { to: '/admin/reports', label: isRtl ? 'البلاغات' : 'Reports', icon: AlertCircle, badge: badges.pendingReports },
        { to: '/admin/activity', label: isRtl ? 'سجل النشاط' : 'Activity Log', icon: Activity },
        { to: '/admin/settings', label: isRtl ? 'الإعدادات' : 'Settings', icon: Settings }
      ]
    }
  ], [badges, isRtl])

  const isNavActive = (item) => {
    if (item.exact) return location.pathname === item.to
    return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
  }

  // Dynamic breadcrumb label from current route
  const breadcrumb = useMemo(() => {
    const p = location.pathname
    const map = [
      { match: /^\/admin\/dashboard$/, parent: null, label: isRtl ? 'لوحة التحكم المركزية' : 'Control Center' },
      { match: /^\/admin\/search$/, parent: isRtl ? 'البحث (Platinum)' : 'Search', label: isRtl ? 'البحث عن مرشحين' : 'Search Candidates' },
      { match: /^\/admin\/cart$/, parent: isRtl ? 'البحث (Platinum)' : 'Search', label: isRtl ? 'سلة المرشحين' : 'Candidate Cart' },
      { match: /^\/admin\/browse$/, parent: isRtl ? 'البحث (Platinum)' : 'Search', label: isRtl ? 'تصفح VIP' : 'VIP Browse' },
      { match: /^\/admin\/candidates\/.+/, parent: { to: '/admin/candidates', label: isRtl ? 'المرشحون' : 'Candidates' }, label: isRtl ? 'ملف المرشح' : 'Candidate Profile' },
      { match: /^\/admin\/candidates$/, parent: null, label: isRtl ? 'إدارة المرشحين' : 'Candidates Management' },
      { match: /^\/admin\/companies\/.+/, parent: { to: '/admin/companies', label: isRtl ? 'الشركات' : 'Companies' }, label: isRtl ? 'ملف الشركة' : 'Company Profile' },
      { match: /^\/admin\/companies$/, parent: null, label: isRtl ? 'الشركات والمصانع' : 'Companies & Factories' },
      { match: /^\/admin\/jobs$/, parent: null, label: isRtl ? 'الوظائف والمراجعة' : 'Jobs & Title Review' },
      { match: /^\/admin\/categories$/, parent: null, label: isRtl ? 'القطاعات الوظيفية' : 'Job Categories' },
      { match: /^\/admin\/job-links$/, parent: null, label: isRtl ? 'روابط واتساب الذكية' : 'WhatsApp Links' },
      { match: /^\/admin\/sales$/, parent: null, label: isRtl ? 'فرق المبيعات والعمولات' : 'Sales Teams & Commissions' },
      { match: /^\/admin\/recommendations$/, parent: null, label: isRtl ? 'طلبات الترشيح' : 'Nominations' },
      { match: /^\/admin\/notifications$/, parent: null, label: isRtl ? 'الإشعارات والتدقيق' : 'Notifications & Conflicts' },
      { match: /^\/admin\/recruitment-requests\/.+/, parent: { to: '/admin/recruitment-requests', label: isRtl ? 'طلبات التوظيف' : 'Requests' }, label: isRtl ? 'تفاصيل الطلب' : 'Request Details' },
      { match: /^\/admin\/recruitment-requests$/, parent: null, label: isRtl ? 'طلبات التوظيف' : 'Recruitment Requests' },
      { match: /^\/admin\/reports$/, parent: null, label: isRtl ? 'البلاغات والشكاوى' : 'Reports & Feedback' },
      { match: /^\/admin\/activity$/, parent: null, label: isRtl ? 'سجل النشاط والأمان' : 'Activity & Audit Log' },
      { match: /^\/admin\/settings$/, parent: null, label: isRtl ? 'إعدادات النظام' : 'System Settings' }
    ]
    return map.find((m) => m.match.test(p)) || { parent: null, label: isRtl ? 'لوحة الإدارة' : 'Admin Portal' }
  }, [isRtl, location.pathname])

  const SepIcon = isRtl ? ChevronLeft : ChevronRight

  return (
    <div className="admin-shell" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Mobile Drawer Backdrop */}
      <div
        className={`admin-drawer-overlay ${mobileOpen ? 'show' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      {/* Smart Collapsible Sidebar */}
      <aside className={`admin-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        {/* Sidebar Brand */}
        <div
          style={{
            height: 64,
            padding: collapsed ? '0 0.75rem' : '0 1rem',
            borderBottom: '1.5px solid #e4e4e7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            gap: '0.5rem',
            flexShrink: 0
          }}
        >
          <Link
            to="/admin/dashboard"
            style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', textDecoration: 'none', minWidth: 0 }}
          >
            <img
              src="/logo.png"
              alt="Asher Jobs"
              style={{ height: 32, width: 'auto', objectFit: 'contain', flexShrink: 0 }}
            />
            {!collapsed && (
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#000000', lineHeight: 1.1, whiteSpace: 'nowrap' }}>
                  {isRtl ? 'عاشر جوبز' : 'Asher Jobs'}
                </div>
                <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#71717a', display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Shield size={10} />
                  <span>{isRtl ? 'نظام الإدارة الذكي' : 'Super Admin OS'}</span>
                </div>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="admin-mobile-menu-btn"
            style={{
              width: 30,
              height: 30,
              borderRadius: '7px',
              border: '1px solid #e4e4e7',
              background: '#fafafa',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        </div>

        {/* Grouped Navigation Links */}
        <nav className="admin-sidebar-scroll" aria-label="Admin navigation">
          {navGroups.map((group) => (
            <div key={group.id} style={{ marginBottom: collapsed ? '0.65rem' : '1rem' }}>
              {!collapsed ? (
                <div
                  style={{
                    fontSize: '0.67rem',
                    fontWeight: 800,
                    color: '#71717a',
                    padding: '0.2rem 0.7rem 0.35rem',
                    letterSpacing: '0.03em',
                    textTransform: 'uppercase'
                  }}
                >
                  {group.title}
                </div>
              ) : (
                <div style={{ height: 1, background: '#f4f4f5', margin: '0.35rem 0.5rem 0.5rem' }} />
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                {group.items.map((item) => {
                  const Icon = item.icon
                  const active = isNavActive(item)
                  const badgeCount = Number(item.badge) || 0

                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`admin-nav-link ${active ? 'active' : ''}`}
                      title={collapsed ? item.label : undefined}
                      style={{
                        justifyContent: collapsed ? 'center' : 'space-between',
                        position: 'relative',
                        padding: collapsed ? '0.6rem' : '0.52rem 0.7rem'
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
                        <Icon size={17} style={{ flexShrink: 0 }} />
                        {!collapsed && (
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.label}
                          </span>
                        )}
                      </span>

                      {badgeCount > 0 && !collapsed && (
                        <span className="admin-nav-badge">{badgeCount > 99 ? '99+' : badgeCount}</span>
                      )}
                      {badgeCount > 0 && collapsed && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 4,
                            [isRtl ? 'left' : 'right']: 4,
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: '#ef4444'
                          }}
                        />
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div
          style={{
            borderTop: '1.5px solid #e4e4e7',
            padding: collapsed ? '0.65rem 0.5rem' : '0.75rem 0.85rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.45rem',
            flexShrink: 0,
            background: '#fafafa'
          }}
        >
          {!collapsed && (
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="admin-nav-link"
              style={{
                background: '#ffffff',
                border: '1px solid #e4e4e7',
                fontSize: '0.8rem',
                color: '#52525b'
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <ExternalLink size={14} />
                <span>{isRtl ? 'معاينة الموقع العام' : 'Preview Public Site'}</span>
              </span>
            </Link>
          )}

          <button
            type="button"
            onClick={toggleCollapsed}
            className="admin-collapse-btn"
            style={{
              width: '100%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'space-between',
              padding: '0.48rem 0.7rem',
              borderRadius: '8px',
              border: '1px solid #e4e4e7',
              background: '#ffffff',
              color: '#3f3f46',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
            title={collapsed ? (isRtl ? 'توسيع القائمة' : 'Expand sidebar') : (isRtl ? 'طي القائمة' : 'Collapse sidebar')}
          >
            {!collapsed && <span>{isRtl ? 'طي القائمة' : 'Collapse Sidebar'}</span>}
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-main-wrap">
        {/* Smart Top Bar */}
        <header className="admin-topbar">
          {/* Start: Mobile Menu + Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="admin-mobile-menu-btn"
              style={{
                width: 36,
                height: 36,
                borderRadius: '8px',
                border: '1px solid #d4d4d8',
                background: '#ffffff',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0
              }}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', minWidth: 0, fontSize: '0.84rem' }}>
              <Link
                to="/admin/dashboard"
                className="admin-topbar-hide-sm"
                style={{ color: '#71717a', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}
              >
                {isRtl ? 'الإدارة' : 'Admin'}
              </Link>
              <SepIcon size={14} className="admin-topbar-hide-sm" style={{ color: '#a1a1aa', flexShrink: 0 }} />
              {breadcrumb.parent && (
                <>
                  {typeof breadcrumb.parent === 'object' ? (
                    <Link
                      to={breadcrumb.parent.to}
                      className="admin-topbar-hide-sm"
                      style={{ color: '#71717a', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' }}
                    >
                      {breadcrumb.parent.label}
                    </Link>
                  ) : (
                    <span className="admin-topbar-hide-sm" style={{ color: '#71717a', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {breadcrumb.parent}
                    </span>
                  )}
                  <SepIcon size={14} className="admin-topbar-hide-sm" style={{ color: '#a1a1aa', flexShrink: 0 }} />
                </>
              )}
              <span style={{ color: '#000000', fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {breadcrumb.label}
              </span>
            </div>
          </div>

          {/* End: Ctrl+K Trigger, Bell, Lang, Admin Pill, Logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="admin-cmd-trigger"
              title={isRtl ? 'بحث سريع وانتقال ذكي (Ctrl+K)' : 'Quick Search & Jump (Ctrl+K)'}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <Search size={14} />
                <span className="admin-cmd-label">{isRtl ? 'بحث وانتقال سريع...' : 'Quick jump...'}</span>
              </span>
              <span className="admin-cmd-shortcut">
                <kbd className="admin-kbd">Ctrl K</kbd>
              </span>
            </button>

            <Link
              to="/admin/notifications"
              title={isRtl ? 'الإشعارات والتدقيق' : 'Notifications'}
              style={{
                position: 'relative',
                width: 36,
                height: 36,
                borderRadius: '8px',
                border: '1px solid #e4e4e7',
                background: location.pathname.startsWith('/admin/notifications') ? '#000000' : '#fafafa',
                color: location.pathname.startsWith('/admin/notifications') ? '#ffffff' : '#18181b',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none'
              }}
            >
              <Bell size={16} />
              {badges.unreadNotifications > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: -4,
                    [isRtl ? 'left' : 'right']: -4,
                    background: '#ef4444',
                    color: '#ffffff',
                    fontSize: '0.62rem',
                    fontWeight: 900,
                    minWidth: 17,
                    height: 17,
                    padding: '0 4px',
                    borderRadius: '999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 0 2px #ffffff'
                  }}
                >
                  {badges.unreadNotifications > 9 ? '9+' : badges.unreadNotifications}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={toggleLang}
              className="btn btn-outline btn-sm"
              style={{ padding: '0.36rem 0.58rem', fontSize: '0.78rem', fontWeight: 800, height: 36 }}
              title={lang === 'ar' ? 'Switch to English' : 'التحويل للعربية'}
            >
              <Globe size={14} />
              <span className="admin-topbar-hide-sm">{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            <div
              className="admin-topbar-hide-sm"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0 0.65rem',
                height: 36,
                borderRadius: '8px',
                background: '#f4f4f5',
                border: '1px solid #e4e4e7',
                fontSize: '0.78rem',
                fontWeight: 800,
                color: '#18181b'
              }}
            >
              <Shield size={13} />
              <span>{user?.email ? user.email.split('@')[0] : (isRtl ? 'المدير' : 'Admin')}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-outline btn-sm"
              title={isRtl ? 'تسجيل الخروج' : 'Logout'}
              style={{
                height: 36,
                padding: '0 0.6rem',
                color: '#dc2626',
                borderColor: '#fecaca',
                fontWeight: 700
              }}
            >
              <LogOut size={15} />
            </button>
          </div>
        </header>

        {/* Active Admin Page */}
        <main className="main-content" style={{ minWidth: 0 }}>
          {children}
        </main>
      </div>

      {/* Global Smart Command Palette */}
      <AdminCommandPalette isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}
