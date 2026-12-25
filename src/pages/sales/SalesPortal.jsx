import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  Globe,
  Inbox,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Unlock,
  UserCheck,
  Users,
  XCircle
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLanguage } from '../../context/LanguageContext'
import { salesApi } from '../../api/sales.api'
import { companyApi } from '../../api/company.api'
import { sanitizePlainText, sanitizePhoneInput } from '../../utils/sanitize'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

const PERIOD_OPTIONS = [
  { key: 'daily', ar: 'يومي', en: 'Daily' },
  { key: 'weekly', ar: 'أسبوعي', en: 'Weekly' },
  { key: 'monthly', ar: 'شهري', en: 'Monthly' },
  { key: 'quarterly', ar: 'ربع سنوي', en: 'Quarterly' },
  { key: 'yearly', ar: 'سنوي', en: 'Yearly' }
]

const PLAN_LABELS = {
  Basic: { ar: 'الأساسية (Basic)', en: 'Basic' },
  Gold: { ar: 'الذهبية (Gold)', en: 'Gold' },
  Platinum: { ar: 'البلاتينية (Platinum)', en: 'Platinum' }
}

const fmtEgp = (n) => `${Number(n || 0).toLocaleString('en-US')} ج.م`
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-CA') : '—')

function DeltaBadge({ pct, isRtl }) {
  const val = Number(pct || 0)
  const positive = val >= 0
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.25rem',
        fontSize: '0.73rem',
        fontWeight: 800,
        padding: '0.18rem 0.5rem',
        borderRadius: '999px',
        background: positive ? '#dcfce7' : '#fee2e2',
        color: positive ? '#166534' : '#991b1b'
      }}
    >
      {positive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
      <span dir="ltr">{positive ? `+${val}%` : `${val}%`}</span>
      <span style={{ opacity: 0.8 }}>{isRtl ? 'عن السابق' : 'vs prev'}</span>
    </span>
  )
}

function CopyButton({ text, isRtl }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = () => {
    navigator.clipboard?.writeText(String(text || ''))
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return (
    <button
      type="button"
      onClick={handleCopy}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.3rem',
        padding: '0.25rem 0.55rem',
        borderRadius: '6px',
        border: '1px solid #d4d4d8',
        background: copied ? '#000000' : '#ffffff',
        color: copied ? '#ffffff' : '#18181b',
        fontSize: '0.73rem',
        fontWeight: 700,
        cursor: 'pointer'
      }}
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      <span>{copied ? (isRtl ? 'تم النسخ' : 'Copied') : (isRtl ? 'نسخ' : 'Copy')}</span>
    </button>
  )
}

export default function SalesPortal() {
  const { user, role, logout } = useAuth()
  const { toggleLang, isRtl } = useLanguage()
  const navigate = useNavigate()
  const isLeader = role === 'sales_leader'

  const [activeTab, setActiveTab] = useState('analytics') // analytics | leads | company | exceptions
  const [period, setPeriod] = useState('monthly')
  const [referenceDate, setReferenceDate] = useState('')
  const [leaderView, setLeaderView] = useState('team') // team | own | <agentId>

  const [analytics, setAnalytics] = useState(null)
  const [livePlans, setLivePlans] = useState([])
  const [leads, setLeads] = useState([])
  const [dummyTrials, setDummyTrials] = useState([])
  const [passwordResets, setPasswordResets] = useState([])
  const [resetBusyId, setResetBusyId] = useState('')
  const [trialForm, setTrialForm] = useState({ phone: '', companyName: '', notes: '' })
  const [trialCreds, setTrialCreds] = useState(null)
  const [freeRequests, setFreeRequests] = useState([])
  const [activeLead, setActiveLead] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [toast, setToast] = useState({ type: '', text: '' })

  // Phone Lookup & Add / Renew state
  const [lookupPhone, setLookupPhone] = useState('')
  const [checkingPhone, setCheckingPhone] = useState(false)
  const [phoneResult, setPhoneResult] = useState(null)
  const [actionMode, setActionMode] = useState(null) // { kind: 'new_paid'|'new_free'|'renew_paid'|'renew_free', company?: obj }
  const [submitting, setSubmitting] = useState(false)
  const [credentialsBanner, setCredentialsBanner] = useState(null)

  // Shared form state for add/renew
  const [form, setForm] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    accountType: 'company',
    governorate: 'الشرقية',
    area: 'العاشر من رمضان',
    planName: 'Basic',
    durationDays: 30,
    amountEgp: 500,
    paymentMethod: 'cash',
    notes: '',
    reason: ''
  })

  // Review free request state (TL)
  const [reviewingReq, setReviewingReq] = useState(null)
  const [reviewNotes, setReviewNotes] = useState('')

  const notify = useCallback((text, type = 'success') => {
    setToast({ text, type })
    setTimeout(() => setToast({ text: '', type: '' }), 4500)
  }, [])

  const loadData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true)
    else setLoading(true)
    try {
      const [aRes, rRes, lRes, tRes, prRes, pRes] = await Promise.all([
        salesApi.getAnalytics({ period, ...(referenceDate ? { referenceDate } : {}) }),
        salesApi.listFreeRequests(),
        salesApi.listLeads(),
        salesApi.listDummyTrials(),
        salesApi.listPasswordResets(),
        companyApi.getPlans().catch(() => ({ data: { data: [] } }))
      ])
      setAnalytics(aRes.data?.data || null)
      setFreeRequests(rRes.data?.data || [])
      setLeads(lRes.data?.data || [])
      setDummyTrials(tRes.data?.data || [])
      setPasswordResets(prRes.data?.data || [])
      setLivePlans(pRes?.data?.data || [])
    } catch (err) {
      notify(err.response?.data?.message || (isRtl ? 'تعذر تحميل البيانات' : 'Failed to load data'), 'error')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [period, referenceDate, notify, isRtl])

  useEffect(() => {
    loadData(false)
  }, [loadData])

  const myTeam = analytics?.teams?.[0] || null
  const cfg = analytics?.config || {}
  const freeQuota = analytics?.freeQuota || { limit: 2, used: 0, pending: 0, approved: 0, remaining: 2 }
  const pendingFreeCount = useMemo(
    () => freeRequests.filter((r) => r.status === 'pending').length,
    [freeRequests]
  )
  const pendingLeadsCount = useMemo(
    () => leads.filter((l) => l.status === 'assigned').length,
    [leads]
  )
  const unseenTrialsCount = useMemo(
    () => (isLeader ? dummyTrials.filter((t) => !t.leaderSeenAt).length : 0),
    [dummyTrials, isLeader]
  )
  const unseenResetsCount = useMemo(
    () => (isLeader ? passwordResets.filter((r) => !r.leaderSeenAt).length : 0),
    [passwordResets, isLeader]
  )

  const handleResetCompanyPassword = async (company) => {
    const confirmMsg = isRtl
      ? `هل تريد إعادة تعيين كلمة المرور لشركة "${company.companyName}"؟ سيتم توليد كلمة مرور مؤقتة وإشعار قائد الفريق والمدير العام، وسيُلزم العميل بتغييرها عند الدخول.`
      : `Reset password for "${company.companyName}"? A temporary password will be generated and Team Leader & Super Admin will be notified.`
    if (!window.confirm(confirmMsg)) return

    setResetBusyId(company._id)
    try {
      const res = await salesApi.resetCompanyPassword(company._id)
      const data = res.data?.data
      if (data?.credentials) {
        setCredentialsBanner({
          companyName: `${data.company?.companyName || company.companyName} (${isRtl ? 'كلمة مرور جديدة' : 'Password Reset'})`,
          ...data.credentials
        })
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
      notify(isRtl ? 'تم إعادة تعيين كلمة المرور وإرسال إشعار لقائد الفريق والمدير العام!' : 'Password reset and TL/Admin notified!')
      await loadData(true)
    } catch (err) {
      notify(err.response?.data?.message || (isRtl ? 'تعذر إعادة تعيين كلمة المرور.' : 'Password reset failed.'), 'error')
    } finally {
      setResetBusyId('')
    }
  }

  const handleMarkResetsSeen = async () => {
    try {
      await salesApi.markPasswordResetsSeen()
      notify(isRtl ? 'تم تحديث حالة الإشعارات.' : 'Marked as seen.')
      await loadData(true)
    } catch {}
  }

  const handleCreateDummyTrial = async (e, overridePayload = null) => {
    e?.preventDefault()
    const raw = overridePayload || trialForm
    const payload = {
      phone: sanitizePhoneInput(raw.phone, 20),
      companyName: sanitizePlainText(raw.companyName, 140),
      notes: sanitizePlainText(raw.notes, 300)
    }
    if (!payload.phone) {
      return notify(isRtl ? 'أدخل رقم هاتف العميل.' : 'Enter client phone number.', 'error')
    }
    setSubmitting(true)
    try {
      const res = await salesApi.createDummyTrial(payload)
      const data = res.data?.data
      if (data?.credentials) {
        setTrialCreds({ companyName: data.trial?.companyName || payload.companyName || payload.phone, isException: data.trial?.isException, ...data.credentials })
      }
      setTrialForm({ phone: '', companyName: '', notes: '' })
      notify(isRtl ? 'تم إنشاء الحساب التجريبي (صالح لاستخدام واحد خلال ساعتين) وإشعار القائد والإدارة!' : '2-hour 1-use trial created and TL/Admin notified!')
      await loadData(true)
    } catch (err) {
      notify(err.response?.data?.message || (isRtl ? 'تعذر إنشاء الحساب التجريبي.' : 'Failed to create trial account.'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleMarkTrialsSeen = async () => {
    try {
      await salesApi.markDummyTrialsSeen()
      notify(isRtl ? 'تم تحديث حالة الإشعارات.' : 'Marked as seen.')
      await loadData(true)
    } catch {}
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  // Phone Check handler
  const handleCheckPhone = async (e) => {
    e?.preventDefault()
    const clean = sanitizePhoneInput(lookupPhone, 20)
    if (!clean) return notify(isRtl ? 'أدخل رقم الهاتف أولاً للتحقق.' : 'Enter a phone number first.', 'error')
    setCheckingPhone(true)
    setActionMode(null)
    try {
      const res = await salesApi.checkCompanyPhone(clean)
      const data = res.data?.data || { exists: false, companies: [] }
      setPhoneResult(data)
      setForm((prev) => ({ ...prev, phone: clean }))
    } catch (err) {
      notify(err.response?.data?.message || (isRtl ? 'تعذر البحث عن رقم الهاتف.' : 'Phone check failed.'), 'error')
    } finally {
      setCheckingPhone(false)
    }
  }

  const getPlanPrice = useCallback((planName) => {
    const p = livePlans.find((x) => x.planName === planName)
    if (!p) return 0
    return Number(p.effectiveMonthlyPrice ?? p.priceEgp ?? p.priceMonthlyEgp ?? 0)
  }, [livePlans])

  const openAction = (kind, company = null, leadOverride = null) => {
    const lead = leadOverride || activeLead
    const plan = company?.subscriptionPlan || lead?.suggestedPlan || 'Basic'
    const officialPrice = getPlanPrice(plan)
    setActionMode({ kind, company })
    setForm((prev) => ({
      ...prev,
      phone: company?.phone || lead?.phone || lookupPhone.trim(),
      companyName: company?.companyName || lead?.companyName || '',
      contactPerson: company?.contactPerson || lead?.contactPerson || '',
      email: company?.email || lead?.email || '',
      governorate: company?.governorate || lead?.governorate || 'الشرقية',
      area: company?.area || lead?.area || 'العاشر من رمضان',
      planName: plan,
      durationDays: 30,
      amountEgp: officialPrice,
      paymentMethod: 'cash',
      notes: lead?.notes || '',
      reason: ''
    }))
  }

  const handleStartLeadConversion = async (lead) => {
    setActiveLead(lead)
    setLookupPhone(lead.phone)
    setActiveTab('company')
    setCheckingPhone(true)
    setActionMode(null)
    try {
      const res = await salesApi.checkCompanyPhone(lead.phone)
      const data = res.data?.data || { exists: false, companies: [] }
      setPhoneResult(data)
      if (!data.exists) {
        openAction('new_paid', null, lead)
      }
    } catch (err) {
      notify(err.response?.data?.message || (isRtl ? 'تعذر التحقق من الرقم.' : 'Phone check failed.'), 'error')
      openAction('new_paid', null, lead)
    } finally {
      setCheckingPhone(false)
    }
  }

  const handleSubmitAction = async (e) => {
    e.preventDefault()
    if (!actionMode) return
    setSubmitting(true)
    try {
      if (actionMode.kind === 'new_paid') {
        const cleanCompanyName = sanitizePlainText(form.companyName, 140)
        const res = await salesApi.createPaidCompany({
          companyName: cleanCompanyName,
          contactPerson: sanitizePlainText(form.contactPerson, 120) || cleanCompanyName,
          email: sanitizePlainText(form.email, 160),
          phone: sanitizePhoneInput(form.phone, 20),
          accountType: form.accountType,
          governorate: sanitizePlainText(form.governorate, 80),
          area: sanitizePlainText(form.area, 100),
          planName: form.planName,
          durationDays: Number(form.durationDays) || 30,
          amountEgp: Number(form.amountEgp),
          paymentMethod: form.paymentMethod,
          notes: sanitizePlainText(form.notes, 400),
          ...(activeLead?._id ? { leadId: activeLead._id } : {})
        })
        const data = res.data?.data
        if (data?.credentials) {
          setCredentialsBanner({
            companyName: data.company?.companyName || cleanCompanyName,
            ...data.credentials
          })
        }
        setActiveLead(null)
        notify(isRtl ? 'تم إنشاء حساب الشركة وتسجيل البيع في أرقامك بنجاح!' : 'Company created and sale added to your numbers!')
      } else if (actionMode.kind === 'renew_paid') {
        await salesApi.renewPaidCompany(actionMode.company._id, {
          planName: form.planName,
          durationDays: Number(form.durationDays) || 30,
          amountEgp: Number(form.amountEgp),
          paymentMethod: form.paymentMethod,
          notes: sanitizePlainText(form.notes, 400),
          ...(activeLead?._id ? { leadId: activeLead._id } : {})
        })
        setActiveLead(null)
        notify(isRtl ? 'تم تجديد الاشتراك المدفوع وتسجيل البيع في أرقامك بنجاح!' : 'Paid subscription renewed and added to your numbers!')
      } else if (actionMode.kind === 'new_free') {
        const cleanCompanyName = sanitizePlainText(form.companyName, 140)
        await salesApi.createFreeRequest({
          requestType: 'new_account',
          companyName: cleanCompanyName,
          contactPerson: sanitizePlainText(form.contactPerson, 120) || cleanCompanyName,
          email: sanitizePlainText(form.email, 160),
          phone: sanitizePhoneInput(form.phone, 20),
          accountType: form.accountType,
          governorate: sanitizePlainText(form.governorate, 80),
          area: sanitizePlainText(form.area, 100),
          planName: form.planName,
          reason: sanitizePlainText(form.reason, 400)
        })
        notify(isRtl ? 'تم إرسال طلب الاشتراك المجاني لقائد الفريق للمراجعة.' : 'Free 1-month request submitted for approval.')
      } else if (actionMode.kind === 'renew_free') {
        await salesApi.createFreeRequest({
          requestType: 'renewal',
          targetCompanyId: actionMode.company._id,
          planName: form.planName,
          reason: sanitizePlainText(form.reason, 400)
        })
        notify(isRtl ? 'تم إرسال طلب التجديد المجاني لقائد الفريق للمراجعة.' : 'Free renewal request submitted for approval.')
      }

      setActionMode(null)
      await loadData(true)
      if (lookupPhone.trim()) {
        const recheck = await salesApi.checkCompanyPhone(lookupPhone.trim()).catch(() => null)
        if (recheck?.data?.data) setPhoneResult(recheck.data.data)
      }
    } catch (err) {
      notify(err.response?.data?.message || (isRtl ? 'حدث خطأ أثناء تنفيذ العملية.' : 'Operation failed.'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReviewFree = async (reqId, action) => {
    setSubmitting(true)
    try {
      const res = await salesApi.reviewFreeRequest(reqId, { action, reviewNotes })
      const data = res.data?.data
      if (data?.credentials) {
        setCredentialsBanner({
          companyName: data.company?.companyName || '',
          ...data.credentials
        })
      }
      notify(
        action === 'approve'
          ? (isRtl ? 'تم اعتماد الطلب وتفعيل الاشتراك لمدة شهر.' : 'Request approved and activated for 1 month.')
          : (isRtl ? 'تم رفض الطلب.' : 'Request rejected.')
      )
      setReviewingReq(null)
      setReviewNotes('')
      await loadData(true)
    } catch (err) {
      notify(err.response?.data?.message || (isRtl ? 'تعذر معالجة الطلب.' : 'Review failed.'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  // Filter sales for Leader individual views
  const filteredLeaderSales = useMemo(() => {
    const all = analytics?.sales || []
    if (!isLeader || leaderView === 'team') return all
    const targetId = leaderView === 'own' ? myTeam?.leader?._id : leaderView
    return all.filter((s) => String(s.salesUserId?._id || s.salesUserId) === String(targetId))
  }, [analytics, isLeader, leaderView, myTeam])

  const selectedAgentForLeader = useMemo(() => {
    if (!isLeader || leaderView === 'team' || leaderView === 'own') return null
    return myTeam?.agents?.find((a) => a._id === leaderView) || null
  }, [isLeader, leaderView, myTeam])

  const maxDailySales = useMemo(() => {
    const arr = analytics?.dailyBreakdown || []
    return Math.max(1, ...arr.map((d) => d.paidSales || 0))
  }, [analytics])

  const displayName = user?.fullName || user?.profile?.fullName || user?.email || user?.phone || ''

  const cardStyle = {
    background: '#ffffff',
    border: '1.5px solid #e4e4e7',
    borderRadius: '14px',
    padding: '1.15rem 1.25rem'
  }

  const inputStyle = {
    width: '100%',
    padding: '0.6rem 0.85rem',
    border: '1.5px solid #d4d4d8',
    borderRadius: '10px',
    fontSize: '0.9rem',
    background: '#ffffff',
    color: '#09090b'
  }

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} style={{ minHeight: '100vh', background: '#f4f4f5', color: '#09090b' }}>
      {/* Top Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: '#000000',
          color: '#ffffff',
          borderBottom: '1px solid #27272a',
          padding: '0.75rem clamp(1rem, 3vw, 2rem)'
        }}
      >
        <div style={{ maxWidth: '1380px', margin: '0 auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <img
              src="/logo.png"
              alt="Asher Jobs"
              style={{
                height: 36,
                width: 36,
                objectFit: 'contain',
                background: '#ffffff',
                borderRadius: '8px',
                padding: '3px',
                flexShrink: 0
              }}
            />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 900, fontSize: '1.02rem' }}>
                  {isRtl ? 'بوابة المبيعات — عاشر جوبز' : 'Asher Jobs Sales Portal'}
                </span>
                <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.15rem 0.55rem', borderRadius: '999px', background: '#ffffff', color: '#000000' }}>
                  {isLeader ? (isRtl ? 'قائد فريق' : 'Team Leader') : (isRtl ? 'مندوب مبيعات' : 'Sales Agent')}
                </span>
              </div>
              <div style={{ fontSize: '0.76rem', color: '#a1a1aa' }}>
                {displayName}
                {(myTeam?.name || user?.profile?.team?.name) ? ` · ${myTeam?.name || user?.profile?.team?.name}` : ''}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={toggleLang}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #3f3f46', background: '#18181b', color: '#ffffff', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
            >
              <Globe size={14} />
              <span>{isRtl ? 'EN' : 'عربي'}</span>
            </button>
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={refreshing}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #3f3f46', background: '#18181b', color: '#ffffff', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
            >
              <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
              <span>{isRtl ? 'تحديث' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid #ef4444', background: 'transparent', color: '#fca5a5', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
            >
              <LogOut size={14} />
              <span>{isRtl ? 'خروج' : 'Logout'}</span>
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: '1380px', margin: '0 auto', padding: '1.25rem clamp(1rem, 3vw, 2rem) 3.5rem' }}>
        {/* Toast */}
        {toast.text && (
          <div
            style={{
              position: 'fixed',
              bottom: 24,
              insetInlineEnd: 24,
              zIndex: 2000,
              padding: '0.85rem 1.25rem',
              borderRadius: '12px',
              background: toast.type === 'error' ? '#991b1b' : '#000000',
              color: '#ffffff',
              fontSize: '0.88rem',
              fontWeight: 700,
              boxShadow: '0 12px 30px rgba(0,0,0,0.25)',
              maxWidth: '90vw'
            }}
          >
            {toast.text}
          </div>
        )}

        {/* New Account Credentials Banner */}
        {credentialsBanner && (
          <div
            style={{
              ...cardStyle,
              background: '#09090b',
              color: '#ffffff',
              borderColor: '#000000',
              marginBottom: '1.25rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '0.95rem', fontWeight: 900, marginBottom: '0.4rem' }}>
                  {isRtl ? `✅ بيانات دخول الحساب الجديد: ${credentialsBanner.companyName}` : `✅ New Account Credentials: ${credentialsBanner.companyName}`}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span style={{ color: '#a1a1aa' }}>{isRtl ? 'البريد:' : 'Email:'}</span>
                    <code dir="ltr">{credentialsBanner.email}</code>
                    <CopyButton text={credentialsBanner.email} isRtl={isRtl} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span style={{ color: '#a1a1aa' }}>{isRtl ? 'الهاتف:' : 'Phone:'}</span>
                    <code dir="ltr">{credentialsBanner.phone}</code>
                    <CopyButton text={credentialsBanner.phone} isRtl={isRtl} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span style={{ color: '#a1a1aa' }}>{isRtl ? 'كلمة المرور المؤقتة:' : 'Temp Password:'}</span>
                    <code dir="ltr" style={{ fontWeight: 900, color: '#fef08a' }}>{credentialsBanner.tempPassword}</code>
                    <CopyButton text={credentialsBanner.tempPassword} isRtl={isRtl} />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCredentialsBanner(null)}
                style={{ padding: '0.35rem 0.75rem', borderRadius: '8px', border: '1px solid #3f3f46', background: '#18181b', color: '#ffffff', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700 }}
              >
                {isRtl ? 'إغلاق' : 'Dismiss'}
              </button>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          {[
            { id: 'analytics', icon: BarChart3, label: isRtl ? 'الأداء والتحليلات' : 'Performance & Analytics' },
            {
              id: 'leads',
              icon: Inbox,
              label: isRtl ? 'بيانات من الإدارة' : 'Admin Leads',
              badge: pendingLeadsCount
            },
            { id: 'company', icon: Building2, label: isRtl ? 'إضافة / تجديد شركة' : 'Add / Renew Company' },
            {
              id: 'trials',
              icon: Clock,
              label: isRtl ? 'حساب تجريبي (ساعتين)' : '2-Hour Trial',
              badge: unseenTrialsCount
            },
            {
              id: 'exceptions',
              icon: Gift,
              label: isRtl ? 'الاستثناءات المجانية (شهر)' : 'Free 1-Month Exceptions',
              badge: isLeader ? pendingFreeCount : 0
            }
          ].map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.68rem 1.15rem',
                  borderRadius: '10px',
                  border: active ? '1.5px solid #000000' : '1.5px solid #d4d4d8',
                  background: active ? '#000000' : '#ffffff',
                  color: active ? '#ffffff' : '#18181b',
                  fontSize: '0.88rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span style={{ fontSize: '0.72rem', fontWeight: 900, padding: '0.1rem 0.45rem', borderRadius: '999px', background: '#ef4444', color: '#ffffff' }}>
                    {tab.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <>
            {/* ============================================================== */}
            {/* TAB 1: ANALYTICS & PERFORMANCE                                 */}
            {/* ============================================================== */}
            {activeTab === 'analytics' && analytics && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Period Filter Strip */}
                <div style={{ ...cardStyle, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}>
                    {PERIOD_OPTIONS.map((p) => {
                      const active = period === p.key
                      return (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => setPeriod(p.key)}
                          style={{
                            padding: '0.45rem 0.9rem',
                            borderRadius: '8px',
                            border: active ? '1.5px solid #000000' : '1.5px solid #e4e4e7',
                            background: active ? '#000000' : '#fafafa',
                            color: active ? '#ffffff' : '#18181b',
                            fontSize: '0.82rem',
                            fontWeight: 800,
                            cursor: 'pointer'
                          }}
                        >
                          {isRtl ? p.ar : p.en}
                        </button>
                      )
                    })}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <input
                      type="date"
                      value={referenceDate}
                      onChange={(e) => setReferenceDate(e.target.value)}
                      style={{ ...inputStyle, width: 'auto', padding: '0.4rem 0.65rem', fontSize: '0.82rem' }}
                    />
                    <span style={{ fontSize: '0.78rem', color: '#52525b', fontWeight: 700 }} dir="ltr">
                      {analytics.label} vs {analytics.prevLabel}
                    </span>
                  </div>
                </div>

                {/* AGENT VIEW (strictly own numbers) */}
                {analytics.scope === 'agent' && analytics.agent && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '0.9rem' }}>
                      <div style={cardStyle}>
                        <div style={{ fontSize: '0.78rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'إجمالي مبيعاتي المدفوعة' : 'My Paid Sales'}</div>
                        <div style={{ fontSize: '1.55rem', fontWeight: 900, margin: '0.35rem 0' }}>{fmtEgp(analytics.agent.paidSales)}</div>
                        <DeltaBadge pct={analytics.deltaSalesPct} isRtl={isRtl} />
                      </div>
                      <div style={cardStyle}>
                        <div style={{ fontSize: '0.78rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'عدد الصفقات المدفوعة' : 'Paid Deals'}</div>
                        <div style={{ fontSize: '1.55rem', fontWeight: 900, margin: '0.35rem 0' }}>{analytics.agent.paidDeals}</div>
                        <div style={{ fontSize: '0.74rem', color: '#52525b' }}>
                          {isRtl ? `${analytics.agent.newAccounts} جديد · ${analytics.agent.renewals} تجديد` : `${analytics.agent.newAccounts} new · ${analytics.agent.renewals} renewal`}
                        </div>
                      </div>
                      <div style={cardStyle}>
                        <div style={{ fontSize: '0.78rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? `عمولتي (${cfg.commissionRatePct}%)` : `Commission (${cfg.commissionRatePct}%)`}</div>
                        <div style={{ fontSize: '1.55rem', fontWeight: 900, margin: '0.35rem 0' }}>{fmtEgp(analytics.agent.baseCommission)}</div>
                        <div style={{ fontSize: '0.74rem', color: '#52525b' }}>{isRtl ? 'على مبيعاتك المدفوعة' : 'On paid sales'}</div>
                      </div>
                      <div style={{ ...cardStyle, background: analytics.agent.netGiftEarned > 0 ? '#000000' : '#ffffff', color: analytics.agent.netGiftEarned > 0 ? '#ffffff' : '#09090b' }}>
                        <div style={{ fontSize: '0.78rem', opacity: 0.78, fontWeight: 700 }}>{isRtl ? 'إجمالي أرباحي + المكافأة' : 'Total Earnings + Gift'}</div>
                        <div style={{ fontSize: '1.55rem', fontWeight: 900, margin: '0.35rem 0' }}>{fmtEgp(analytics.agent.totalEarnings)}</div>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                          {analytics.agent.netGiftEarned > 0
                            ? (isRtl ? `🎁 تم فتح مكافأة صافية: ${fmtEgp(analytics.agent.netGiftEarned)}` : `🎁 Net gift unlocked: ${fmtEgp(analytics.agent.netGiftEarned)}`)
                            : (isRtl ? `المكافأة عند الهدف: ${fmtEgp(cfg.netGiftEgp)}` : `Gift at target: ${fmtEgp(cfg.netGiftEgp)}`)}
                        </div>
                      </div>
                    </div>

                    {/* Target Progress + Free Quota */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '0.9rem' }}>
                      <div style={cardStyle}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                          <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>{isRtl ? 'التقدم نحو الهدف الشهري' : 'Monthly Target Progress'}</span>
                          <span style={{ fontWeight: 900, fontSize: '0.95rem' }}>{analytics.agent.targetPct}%</span>
                        </div>
                        <div style={{ width: '100%', height: 10, borderRadius: '999px', background: '#e4e4e7', overflow: 'hidden' }}>
                          <div style={{ width: `${Math.min(100, analytics.agent.targetPct)}%`, height: '100%', background: analytics.agent.targetAchieved ? '#16a34a' : '#000000', transition: 'width 0.4s ease' }} />
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#52525b', marginTop: '0.45rem' }}>
                          {isRtl
                            ? `الهدف الشهري: ${fmtEgp(cfg.agentMonthlyTargetEgp)} — عند التحقيق تفتح مكافأة شهر صافي ${fmtEgp(cfg.netGiftEgp)}`
                            : `Target: ${fmtEgp(cfg.agentMonthlyTargetEgp)} — Unlocks ${fmtEgp(cfg.netGiftEgp)} net gift`}
                        </div>
                      </div>

                      <div style={cardStyle}>
                        <div style={{ fontWeight: 800, fontSize: '0.9rem', marginBottom: '0.4rem' }}>{isRtl ? 'رصيد الاستثناءات المجانية هذا الشهر' : 'Monthly Free Exceptions Quota'}</div>
                        <div style={{ fontSize: '1.35rem', fontWeight: 900 }}>
                          {freeQuota.remaining} / {freeQuota.limit} <span style={{ fontSize: '0.82rem', color: '#71717a', fontWeight: 600 }}>{isRtl ? 'متبقي' : 'remaining'}</span>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#52525b', marginTop: '0.3rem' }}>
                          {isRtl ? `قيد المراجعة: ${freeQuota.pending} · معتمد: ${freeQuota.approved}` : `Pending: ${freeQuota.pending} · Approved: ${freeQuota.approved}`}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* TEAM LEADER VIEW */}
                {analytics.scope === 'leader' && myTeam && (
                  <>
                    {/* Leader View Switcher: Combined / Own / Individual Agent */}
                    <div style={{ ...cardStyle, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#52525b', marginInlineEnd: '0.25rem' }}>
                        {isRtl ? 'عرض:' : 'View:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setLeaderView('team')}
                        style={{ padding: '0.4rem 0.85rem', borderRadius: '8px', border: leaderView === 'team' ? '1.5px solid #000' : '1.5px solid #e4e4e7', background: leaderView === 'team' ? '#000' : '#fafafa', color: leaderView === 'team' ? '#fff' : '#18181b', fontSize: '0.82rem', fontWeight: 800, cursor: 'pointer' }}
                      >
                        {isRtl ? 'الفريق بالكامل' : 'Entire Team'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setLeaderView('own')}
                        style={{ padding: '0.4rem 0.85rem', borderRadius: '8px', border: leaderView === 'own' ? '1.5px solid #000' : '1.5px solid #e4e4e7', background: leaderView === 'own' ? '#000' : '#fafafa', color: leaderView === 'own' ? '#fff' : '#18181b', fontSize: '0.82rem', fontWeight: 800, cursor: 'pointer' }}
                      >
                        {isRtl ? 'مبيعاتي الشخصية' : 'My Own Sales'}
                      </button>
                      {(myTeam.agents || []).map((a) => (
                        <button
                          key={a._id}
                          type="button"
                          onClick={() => setLeaderView(a._id)}
                          style={{ padding: '0.4rem 0.85rem', borderRadius: '8px', border: leaderView === a._id ? '1.5px solid #000' : '1.5px solid #e4e4e7', background: leaderView === a._id ? '#000' : '#fafafa', color: leaderView === a._id ? '#fff' : '#18181b', fontSize: '0.82rem', fontWeight: 800, cursor: 'pointer' }}
                        >
                          {a.fullName}
                        </button>
                      ))}
                    </div>

                    {leaderView === 'team' && (
                      <>
                        {/* Team Summary KPIs */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 205px), 1fr))', gap: '0.9rem' }}>
                          <div style={cardStyle}>
                            <div style={{ fontSize: '0.78rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'مبيعات الفريق (المناديب)' : 'Agents Paid Sales'}</div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0.3rem 0' }}>{fmtEgp(myTeam.agentsPaidSales)}</div>
                            <DeltaBadge pct={analytics.comparison?.paidSalesDeltaPct} isRtl={isRtl} />
                          </div>
                          <div style={cardStyle}>
                            <div style={{ fontSize: '0.78rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? `عمولة القيادة (${cfg.tlTeamOverrideRatePct}%)` : `Leader Override (${cfg.tlTeamOverrideRatePct}%)`}</div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0.3rem 0' }}>{fmtEgp(myTeam.leader?.teamOverrideCommission)}</div>
                            <div style={{ fontSize: '0.73rem', color: '#52525b' }}>{isRtl ? 'على مبيعات مناديب الفريق' : 'Over all team agents sales'}</div>
                          </div>
                          <div style={{ ...cardStyle, background: myTeam.leader?.currentMonthUnlocked ? '#f0fdf4' : '#fef2f2', borderColor: myTeam.leader?.currentMonthUnlocked ? '#86efac' : '#fecaca' }}>
                            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: myTeam.leader?.currentMonthUnlocked ? '#166534' : '#991b1b', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              {myTeam.leader?.currentMonthUnlocked ? <Unlock size={14} /> : <Lock size={14} />}
                              <span>{myTeam.leader?.currentMonthUnlocked ? (isRtl ? 'مبيعاتك الشخصية مُفعّلة ✓' : 'Solo Sales Unlocked ✓') : (isRtl ? 'مبيعاتك الشخصية مقفولة' : 'Solo Sales Locked')}</span>
                            </div>
                            <div style={{ fontSize: '1.35rem', fontWeight: 900, margin: '0.3rem 0', color: myTeam.leader?.currentMonthUnlocked ? '#166534' : '#991b1b' }}>
                              {myTeam.leader?.currentMonthUnlocked ? fmtEgp(myTeam.leader?.ownCountedCommission) : fmtEgp(myTeam.leader?.ownUncountedSales)}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#3f3f46' }}>
                              {myTeam.leader?.currentMonthUnlocked
                                ? (isRtl ? `مبيعات محتسبة: ${fmtEgp(myTeam.leader?.ownCountedSales)}` : `Counted solo sales: ${fmtEgp(myTeam.leader?.ownCountedSales)}`)
                                : (isRtl ? 'غير محتسبة حتى يحقق كل مناديب الفريق التارجت' : 'Uncounted until all agents hit target')}
                            </div>
                          </div>
                          <div style={{ ...cardStyle, background: '#000000', color: '#ffffff' }}>
                            <div style={{ fontSize: '0.78rem', opacity: 0.78, fontWeight: 700 }}>{isRtl ? 'إجمالي مستحقاتي كقائد فريق' : 'My Total Leader Earnings'}</div>
                            <div style={{ fontSize: '1.55rem', fontWeight: 900, margin: '0.3rem 0' }}>{fmtEgp(myTeam.leader?.totalEarnings)}</div>
                            <div style={{ fontSize: '0.74rem', color: (myTeam.leader?.netGiftEarned || 0) > 0 ? '#86efac' : '#d4d4d8', fontWeight: 700 }}>
                              {(myTeam.leader?.netGiftEarned || 0) > 0
                                ? (isRtl ? `🎁 تشمل مكافأة صافية: ${fmtEgp(myTeam.leader.netGiftEarned)}` : `🎁 Includes net gift: ${fmtEgp(myTeam.leader.netGiftEarned)}`)
                                : (isRtl ? `المكافأة الصافية (${fmtEgp(cfg.netGiftEgp)}) تُفتح عند تحقيق كل المناديب للتارجت` : `Net gift (${fmtEgp(cfg.netGiftEgp)}) unlocks when all agents hit target`)}
                            </div>
                          </div>
                        </div>

                        {/* Agents Individual Cards */}
                        <div style={cardStyle}>
                          <h3 style={{ margin: '0 0 0.85rem', fontSize: '0.98rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <Users size={17} />
                            <span>{isRtl ? 'أداء أعضاء الفريق' : 'Team Members Performance'}</span>
                          </h3>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '0.85rem' }}>
                            {(myTeam.agents || []).map((a) => (
                              <div key={a._id} style={{ border: '1.5px solid #e4e4e7', borderRadius: '12px', padding: '0.95rem', background: '#fafafa' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                                  <span style={{ fontWeight: 900, fontSize: '0.92rem' }}>{a.fullName}</span>
                                  <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '999px', background: a.targetAchieved ? '#dcfce7' : '#e4e4e7', color: a.targetAchieved ? '#166534' : '#3f3f46' }}>
                                    {a.targetAchieved ? (isRtl ? 'حقق التارجت ✓' : 'Hit Target ✓') : `${a.targetPct}%`}
                                  </span>
                                </div>
                                <div style={{ fontSize: '1.15rem', fontWeight: 900, marginBottom: '0.35rem' }}>{fmtEgp(a.paidSales)}</div>
                                <div style={{ width: '100%', height: 7, borderRadius: '999px', background: '#e4e4e7', overflow: 'hidden', marginBottom: '0.5rem' }}>
                                  <div style={{ width: `${Math.min(100, a.targetPct)}%`, height: '100%', background: a.targetAchieved ? '#16a34a' : '#000' }} />
                                </div>
                                <div style={{ fontSize: '0.76rem', color: '#52525b', display: 'flex', justifyContent: 'space-between' }}>
                                  <span>{isRtl ? `عمولة: ${fmtEgp(a.baseCommission)}` : `Comm: ${fmtEgp(a.baseCommission)}`}</span>
                                  <span>{isRtl ? `مكافأة: ${fmtEgp(a.netGiftEarned)}` : `Gift: ${fmtEgp(a.netGiftEarned)}`}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {leaderView === 'own' && myTeam.leader && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '0.9rem' }}>
                        <div style={cardStyle}>
                          <div style={{ fontSize: '0.78rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'مبيعاتي الشخصية (المدفوعة)' : 'My Own Paid Sales'}</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0.3rem 0' }}>{fmtEgp(myTeam.leader.paidSales)}</div>
                          <div style={{ fontSize: '0.74rem', color: '#52525b' }}>{isRtl ? `${myTeam.leader.paidDeals} صفقة` : `${myTeam.leader.paidDeals} deals`}</div>
                        </div>
                        <div style={cardStyle}>
                          <div style={{ fontSize: '0.78rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'المحتسبة للعمولة (بعد تحقق التارجت)' : 'Counted Solo Sales'}</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0.3rem 0', color: '#166534' }}>{fmtEgp(myTeam.leader.ownCountedSales)}</div>
                          <div style={{ fontSize: '0.74rem', color: '#52525b' }}>{isRtl ? `عمولتها: ${fmtEgp(myTeam.leader.ownCountedCommission)}` : `Commission: ${fmtEgp(myTeam.leader.ownCountedCommission)}`}</div>
                        </div>
                        <div style={cardStyle}>
                          <div style={{ fontSize: '0.78rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'غير المحتسبة (قبل تحقق الفريق)' : 'Uncounted Solo Sales'}</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0.3rem 0', color: '#991b1b' }}>{fmtEgp(myTeam.leader.ownUncountedSales)}</div>
                          <div style={{ fontSize: '0.74rem', color: '#52525b' }}>{isRtl ? 'تُسجّل ولا تُحتسب عمولة قبل تحقيق الكل' : 'Not counted before team hits target'}</div>
                        </div>
                      </div>
                    )}

                    {selectedAgentForLeader && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '0.9rem' }}>
                        <div style={cardStyle}>
                          <div style={{ fontSize: '0.78rem', color: '#71717a', fontWeight: 700 }}>{selectedAgentForLeader.fullName}</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0.3rem 0' }}>{fmtEgp(selectedAgentForLeader.paidSales)}</div>
                          <div style={{ fontSize: '0.74rem', color: '#52525b' }}>{isRtl ? `${selectedAgentForLeader.paidDeals} صفقة مدفوعة` : `${selectedAgentForLeader.paidDeals} paid deals`}</div>
                        </div>
                        <div style={cardStyle}>
                          <div style={{ fontSize: '0.78rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'التقدم للهدف' : 'Target Progress'}</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0.3rem 0' }}>{selectedAgentForLeader.targetPct}%</div>
                          <div style={{ fontSize: '0.74rem', color: selectedAgentForLeader.targetAchieved ? '#166534' : '#52525b', fontWeight: 700 }}>
                            {selectedAgentForLeader.targetAchieved ? (isRtl ? 'تم تحقيق الهدف ✓' : 'Target Achieved ✓') : (isRtl ? 'قيد التنفيذ' : 'In Progress')}
                          </div>
                        </div>
                        <div style={cardStyle}>
                          <div style={{ fontSize: '0.78rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'العمولة + المكافأة' : 'Commission + Gift'}</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0.3rem 0' }}>{fmtEgp(selectedAgentForLeader.totalEarnings)}</div>
                          <div style={{ fontSize: '0.74rem', color: '#52525b' }}>{fmtEgp(selectedAgentForLeader.baseCommission)} + {fmtEgp(selectedAgentForLeader.netGiftEarned)}</div>
                        </div>
                      </div>
                    )}

                    {/* Daily Breakdown Bar Chart */}
                    {leaderView === 'team' && (analytics.dailyBreakdown || []).length > 0 && (
                      <div style={cardStyle}>
                        <h3 style={{ margin: '0 0 0.85rem', fontSize: '0.95rem', fontWeight: 900 }}>
                          {isRtl ? 'المبيعات اليومية خلال الفترة' : 'Daily Sales Breakdown'}
                        </h3>
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.45rem', height: 150, overflowX: 'auto', paddingBottom: '0.5rem' }}>
                          {analytics.dailyBreakdown.map((d) => {
                            const h = Math.max(8, Math.round((d.paidSales / maxDailySales) * 115))
                            return (
                              <div key={d.date} title={`${d.date}: ${fmtEgp(d.paidSales)} (${d.deals})`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 44, flex: '1 0 44px' }}>
                                <div style={{ fontSize: '0.66rem', fontWeight: 800, color: '#3f3f46', marginBottom: 4 }}>{Math.round(d.paidSales)}</div>
                                <div style={{ width: '70%', maxWidth: 36, height: h, background: '#000000', borderRadius: '6px 6px 0 0' }} />
                                <div style={{ fontSize: '0.66rem', color: '#71717a', marginTop: 4 }} dir="ltr">{d.date.slice(5)}</div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Sales Ledger Table */}
                <div style={{ ...cardStyle, overflowX: 'auto' }}>
                  <h3 style={{ margin: '0 0 0.85rem', fontSize: '0.95rem', fontWeight: 900 }}>
                    {isRtl ? 'سجل العمليات والمبيعات' : 'Sales Ledger'}
                  </h3>
                  {(isLeader ? filteredLeaderSales : (analytics.sales || [])).length === 0 ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: '#71717a', fontSize: '0.88rem' }}>
                      {isRtl ? 'لا توجد مبيعات مسجلة في هذه الفترة.' : 'No sales recorded for this period.'}
                    </div>
                  ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1.5px solid #e4e4e7', textAlign: isRtl ? 'right' : 'left', color: '#52525b' }}>
                          <th style={{ padding: '0.6rem' }}>{isRtl ? 'التاريخ' : 'Date'}</th>
                          <th style={{ padding: '0.6rem' }}>{isRtl ? 'الشركة' : 'Company'}</th>
                          <th style={{ padding: '0.6rem' }}>{isRtl ? 'الهاتف' : 'Phone'}</th>
                          {isLeader && <th style={{ padding: '0.6rem' }}>{isRtl ? 'المسؤول' : 'Rep'}</th>}
                          <th style={{ padding: '0.6rem' }}>{isRtl ? 'النوع' : 'Type'}</th>
                          <th style={{ padding: '0.6rem' }}>{isRtl ? 'الباقة' : 'Plan'}</th>
                          <th style={{ padding: '0.6rem' }}>{isRtl ? 'القيمة' : 'Amount'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(isLeader ? filteredLeaderSales : (analytics.sales || [])).map((s) => (
                          <tr key={s._id} style={{ borderBottom: '1px solid #f4f4f5' }}>
                            <td style={{ padding: '0.6rem' }} dir="ltr">{s.cairoDate}</td>
                            <td style={{ padding: '0.6rem', fontWeight: 700 }}>{s.companyName}</td>
                            <td style={{ padding: '0.6rem' }} dir="ltr">{s.companyPhone}</td>
                            {isLeader && <td style={{ padding: '0.6rem' }}>{s.salesUserId?.fullName || '—'}</td>}
                            <td style={{ padding: '0.6rem' }}>
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '999px', background: s.paymentType === 'free_exception' ? '#fef3c7' : '#f4f4f5', color: s.paymentType === 'free_exception' ? '#92400e' : '#18181b' }}>
                                {s.paymentType === 'free_exception'
                                  ? (isRtl ? 'استثناء مجاني' : 'Free Exception')
                                  : s.saleType === 'renewal' ? (isRtl ? 'تجديد' : 'Renewal') : (isRtl ? 'حساب جديد' : 'New')}
                              </span>
                            </td>
                            <td style={{ padding: '0.6rem' }}>{s.planName}</td>
                            <td style={{ padding: '0.6rem', fontWeight: 800 }}>{s.paymentType === 'free_exception' ? (isRtl ? 'مجاني' : 'Free') : fmtEgp(s.amountEgp)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Accounts Table (Read-only ownership — only Super Admin assigns leads/accounts) */}
                <div style={{ ...cardStyle, overflowX: 'auto' }}>
                  <h3 style={{ margin: '0 0 0.85rem', fontSize: '0.95rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <UserCheck size={17} />
                    <span>{isLeader ? (isRtl ? 'حسابات الفريق (عرض فقط)' : 'Team Accounts (Read-Only)') : (isRtl ? 'الحسابات المسندة لي' : 'My Assigned Companies')}</span>
                  </h3>
                  {(analytics.assignedCompanies || []).length === 0 ? (
                    <div style={{ padding: '1.5rem', textAlign: 'center', color: '#71717a', fontSize: '0.86rem' }}>
                      {isRtl ? 'لا توجد حسابات مسندة حتى الآن.' : 'No assigned accounts yet.'}
                    </div>
                  ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1.5px solid #e4e4e7', textAlign: isRtl ? 'right' : 'left', color: '#52525b' }}>
                          <th style={{ padding: '0.6rem' }}>{isRtl ? 'الشركة' : 'Company'}</th>
                          <th style={{ padding: '0.6rem' }}>{isRtl ? 'الهاتف' : 'Phone'}</th>
                          <th style={{ padding: '0.6rem' }}>{isRtl ? 'الباقة' : 'Plan'}</th>
                          <th style={{ padding: '0.6rem' }}>{isRtl ? 'انتهاء الاشتراك' : 'Expiry'}</th>
                          {isLeader && <th style={{ padding: '0.6rem' }}>{isRtl ? 'المسؤول عن الحساب' : 'Owner'}</th>}
                          <th style={{ padding: '0.6rem' }}>{isRtl ? 'كلمة المرور' : 'Password'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(analytics.assignedCompanies || []).map((c) => (
                          <tr key={c._id} style={{ borderBottom: '1px solid #f4f4f5' }}>
                            <td style={{ padding: '0.6rem', fontWeight: 700 }}>{c.companyName}</td>
                            <td style={{ padding: '0.6rem' }} dir="ltr">{c.phone}</td>
                            <td style={{ padding: '0.6rem' }}>{c.subscriptionPlan}</td>
                            <td style={{ padding: '0.6rem' }} dir="ltr">{fmtDate(c.subscriptionEndDate)}</td>
                            {isLeader && (
                              <td style={{ padding: '0.6rem', fontWeight: 700, color: '#3f3f46' }}>
                                {c.assignedToSalesUserId?.fullName || '—'}
                              </td>
                            )}
                            <td style={{ padding: '0.6rem' }}>
                              {c.canResetPassword ? (
                                <button
                                  type="button"
                                  disabled={resetBusyId === c._id}
                                  onClick={() => handleResetCompanyPassword(c)}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.3rem',
                                    padding: '0.34rem 0.7rem',
                                    borderRadius: '7px',
                                    border: '1px solid #000',
                                    background: '#fff',
                                    color: '#000',
                                    fontSize: '0.76rem',
                                    fontWeight: 800,
                                    cursor: 'pointer'
                                  }}
                                >
                                  <KeyRound size={12} />
                                  <span>{resetBusyId === c._id ? '...' : (isRtl ? 'إعادة تعيين' : 'Reset')}</span>
                                </button>
                              ) : (
                                <span style={{ fontSize: '0.74rem', color: '#a1a1aa' }}>—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Team Leader Notification / Audit Log for Password Resets */}
                {(isLeader || passwordResets.length > 0) && (
                  <div style={{ ...cardStyle, overflowX: 'auto' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
                      <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <KeyRound size={16} />
                        <span>{isLeader ? (isRtl ? 'إشعارات وسجل إعادة تعيين كلمات المرور للفريق' : 'Team Password Reset Alerts') : (isRtl ? 'سجل إعادة تعيين كلمات المرور' : 'My Password Reset History')}</span>
                        {isLeader && unseenResetsCount > 0 && (
                          <span style={{ fontSize: '0.7rem', fontWeight: 900, padding: '0.1rem 0.45rem', borderRadius: '999px', background: '#ef4444', color: '#fff' }}>
                            {unseenResetsCount}
                          </span>
                        )}
                      </h3>
                      {isLeader && unseenResetsCount > 0 && (
                        <button type="button" onClick={handleMarkResetsSeen} style={{ padding: '0.35rem 0.75rem', borderRadius: '8px', border: '1px solid #d4d4d8', background: '#fff', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer' }}>
                          {isRtl ? `تم الاطلاع (${unseenResetsCount})` : `Mark seen (${unseenResetsCount})`}
                        </button>
                      )}
                    </div>
                    {passwordResets.length === 0 ? (
                      <div style={{ padding: '1.25rem', textAlign: 'center', color: '#71717a', fontSize: '0.84rem' }}>
                        {isRtl ? 'لا توجد عمليات إعادة تعيين كلمات مرور مسجلة حتى الآن.' : 'No password resets recorded yet.'}
                      </div>
                    ) : (
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '1.5px solid #e4e4e7', textAlign: isRtl ? 'right' : 'left', color: '#52525b' }}>
                            <th style={{ padding: '0.55rem' }}>{isRtl ? 'الشركة' : 'Company'}</th>
                            <th style={{ padding: '0.55rem' }}>{isRtl ? 'الهاتف' : 'Phone'}</th>
                            {isLeader && <th style={{ padding: '0.55rem' }}>{isRtl ? 'قام بالتعيين' : 'Reset By'}</th>}
                            <th style={{ padding: '0.55rem' }}>{isRtl ? 'التوقيت' : 'Date & Time'}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {passwordResets.map((r) => (
                            <tr key={r._id} style={{ borderBottom: '1px solid #f4f4f5', background: isLeader && !r.leaderSeenAt ? '#fffbeb' : 'transparent' }}>
                              <td style={{ padding: '0.55rem', fontWeight: 700 }}>
                                {r.companyName}
                                {isLeader && !r.leaderSeenAt && (
                                  <span style={{ marginInlineStart: 6, fontSize: '0.68rem', fontWeight: 800, padding: '0.1rem 0.4rem', borderRadius: '999px', background: '#ef4444', color: '#fff' }}>
                                    {isRtl ? 'جديد' : 'NEW'}
                                  </span>
                                )}
                              </td>
                              <td style={{ padding: '0.55rem' }} dir="ltr">{r.companyPhone}</td>
                              {isLeader && <td style={{ padding: '0.55rem' }}>{r.resetByUserId?.fullName || '—'}</td>}
                              <td style={{ padding: '0.55rem' }} dir="ltr">{r.createdAt ? new Date(r.createdAt).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB: ADMIN-SENT LEADS (ONLY FOR THIS SALESPERSON)              */}
            {/* ============================================================== */}
            {activeTab === 'leads' && (
              <div style={cardStyle}>
                <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.05rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Inbox size={18} />
                  <span>{isRtl ? 'بيانات شركات مرسلة لك من الإدارة' : 'Company Leads Sent by Super Admin'}</span>
                </h2>
                <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: '#52525b' }}>
                  {isRtl
                    ? 'عندما تقوم بإنشاء حساب الشركة أو تجديد اشتراكها من هذه القائمة، يُضاف البيع مباشرةً إلى هدفك وعمولتك.'
                    : 'When you create or renew a company account from this list, the sale is credited directly to your target & commission.'}
                </p>

                {leads.length === 0 ? (
                  <div style={{ padding: '2.5rem', textAlign: 'center', color: '#71717a', fontSize: '0.88rem' }}>
                    {isRtl ? 'لا توجد بيانات مرسلة لك من الإدارة حالياً.' : 'No leads assigned to you yet.'}
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: '0.9rem' }}>
                    {leads.map((lead) => (
                      <div key={lead._id} style={{ border: '1.5px solid #e4e4e7', borderRadius: '12px', padding: '1rem', background: lead.status === 'assigned' ? '#ffffff' : '#fafafa' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.45rem' }}>
                          <div>
                            <div style={{ fontWeight: 900, fontSize: '0.96rem' }}>{lead.companyName}</div>
                            <div style={{ fontSize: '0.78rem', color: '#52525b' }}>{lead.contactPerson || '—'}</div>
                          </div>
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.16rem 0.52rem', borderRadius: '999px', background: lead.status === 'converted' ? '#dcfce7' : lead.status === 'cancelled' ? '#fee2e2' : '#fef3c7', color: lead.status === 'converted' ? '#166534' : lead.status === 'cancelled' ? '#991b1b' : '#92400e' }}>
                            {lead.status === 'converted' ? (isRtl ? 'تم التحويل لحساب ✓' : 'Converted ✓') : lead.status === 'cancelled' ? (isRtl ? 'ملغى' : 'Cancelled') : (isRtl ? 'بانتظار التنفيذ' : 'Assigned')}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#3f3f46', lineHeight: 1.7, marginBottom: '0.65rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <strong dir="ltr">{lead.phone}</strong>
                            <CopyButton text={lead.phone} isRtl={isRtl} />
                          </div>
                          {lead.email && <div dir="ltr" style={{ color: '#52525b' }}>{lead.email}</div>}
                          <div>{lead.governorate} — {lead.area} · {isRtl ? 'الباقة المقترحة:' : 'Suggested:'} <strong>{lead.suggestedPlan}</strong></div>
                          {lead.notes && (
                            <div style={{ marginTop: '0.35rem', padding: '0.45rem 0.6rem', background: '#f4f4f5', borderRadius: '8px', fontSize: '0.78rem' }}>
                              {lead.notes}
                            </div>
                          )}
                        </div>
                        {lead.status === 'assigned' && (
                          <button
                            type="button"
                            onClick={() => handleStartLeadConversion(lead)}
                            style={{ width: '100%', padding: '0.58rem', borderRadius: '8px', border: 'none', background: '#000', color: '#fff', fontWeight: 800, fontSize: '0.83rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
                          >
                            <Plus size={15} />
                            <span>{isRtl ? 'إنشاء الحساب / تجديد وإضافة للهدف' : 'Create / Renew & Credit My Target'}</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB: DUMMY 2-HOUR 1-USE TRIAL ACCOUNTS                         */}
            {/* ============================================================== */}
            {activeTab === 'trials' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                <form onSubmit={handleCreateDummyTrial} style={cardStyle}>
                  <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.05rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Clock size={18} />
                    <span>{isRtl ? 'إنشاء حساب تجريبي (استخدام واحد خلال ساعتين)' : 'Create 2-Hour / 1-Use Trial Account'}</span>
                  </h2>
                  <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: '#52525b' }}>
                    {isRtl
                      ? 'صالح لاستخدام واحد فقط خلال ساعتين. كل رقم هاتف شركة يحق له تجربة واحدة فقط خلال السنة — يمكن لقائد الفريق إضافته كاستثناء مرة أخرى فقط إذا لم يُستخدم الحساب السابق. يتم إشعار قائد الفريق والمدير العام تلقائياً.'
                      : 'Valid for 1 use within 2 hours. Max 1 per client phone per year — Team Leader can grant an exception again only if the prior trial was unused. Notifies Team Leader & Super Admin.'}
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '0.8rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'رقم هاتف العميل *' : 'Client Phone *'}</label>
                      <input required dir="ltr" placeholder="010XXXXXXXX" style={inputStyle} value={trialForm.phone} onChange={(e) => setTrialForm({ ...trialForm, phone: e.target.value })} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'اسم الشركة (اختياري)' : 'Company Name (optional)'}</label>
                      <input style={inputStyle} value={trialForm.companyName} onChange={(e) => setTrialForm({ ...trialForm, companyName: e.target.value })} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'ملاحظات (اختياري)' : 'Notes (optional)'}</label>
                      <input style={inputStyle} value={trialForm.notes} onChange={(e) => setTrialForm({ ...trialForm, notes: e.target.value })} />
                    </div>
                  </div>
                  <div style={{ marginTop: '0.9rem', display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" disabled={submitting} style={{ padding: '0.62rem 1.3rem', borderRadius: '10px', border: 'none', background: '#000', color: '#fff', fontWeight: 800, fontSize: '0.88rem', cursor: 'pointer' }}>
                      {submitting ? (isRtl ? 'جاري الإنشاء...' : 'Creating...') : (isRtl ? 'إنشاء حساب تجريبي (ساعتين)' : 'Create 2-Hour Trial')}
                    </button>
                  </div>
                </form>

                {trialCreds && (
                  <div style={{ ...cardStyle, background: '#09090b', color: '#fff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div>
                        <div style={{ fontWeight: 900, marginBottom: '0.4rem' }}>
                          {isRtl ? `⏱ بيانات الحساب التجريبي (ساعتين / استخدام واحد): ${trialCreds.companyName}` : `⏱ Trial Credentials (2h / 1 use): ${trialCreds.companyName}`}
                          {trialCreds.isException ? (isRtl ? ' [استثناء قائد]' : ' [TL Exception]') : ''}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.84rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: '#a1a1aa' }}>Email:</span><code dir="ltr">{trialCreds.email}</code><CopyButton text={trialCreds.email} isRtl={isRtl} /></div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: '#a1a1aa' }}>Password:</span><code dir="ltr" style={{ color: '#fef08a', fontWeight: 900 }}>{trialCreds.tempPassword}</code><CopyButton text={trialCreds.tempPassword} isRtl={isRtl} /></div>
                          <div style={{ color: '#d4d4d8' }}>{isRtl ? 'ينتهي:' : 'Expires:'} <strong dir="ltr">{new Date(trialCreds.expiresAt).toLocaleString('en-GB')}</strong></div>
                        </div>
                      </div>
                      <button type="button" onClick={() => setTrialCreds(null)} style={{ padding: '0.3rem 0.7rem', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700 }}>
                        {isRtl ? 'إغلاق' : 'Dismiss'}
                      </button>
                    </div>
                  </div>
                )}

                <div style={{ ...cardStyle, overflowX: 'auto' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
                    <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 900 }}>
                      {isLeader ? (isRtl ? 'الحسابات التجريبية لفريقك (إشعارات مباشرة)' : 'Team Trial Accounts') : (isRtl ? 'سجل الحسابات التجريبية التي أنشأتها' : 'My Created Trials')}
                    </h3>
                    {isLeader && unseenTrialsCount > 0 && (
                      <button type="button" onClick={handleMarkTrialsSeen} style={{ padding: '0.38rem 0.8rem', borderRadius: '8px', border: '1px solid #d4d4d8', background: '#fff', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer' }}>
                        {isRtl ? `تم الاطلاع على الكل (${unseenTrialsCount})` : `Mark all seen (${unseenTrialsCount})`}
                      </button>
                    )}
                  </div>
                  {dummyTrials.length === 0 ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: '#71717a' }}>{isRtl ? 'لا توجد حسابات تجريبية بعد.' : 'No trial accounts yet.'}</div>
                  ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1.5px solid #e4e4e7', textAlign: isRtl ? 'right' : 'left', color: '#52525b' }}>
                          <th style={{ padding: '0.55rem' }}>{isRtl ? 'الهاتف' : 'Phone'}</th>
                          <th style={{ padding: '0.55rem' }}>{isRtl ? 'الاسم' : 'Company'}</th>
                          {isLeader && <th style={{ padding: '0.55rem' }}>{isRtl ? 'أنشأه' : 'Created By'}</th>}
                          <th style={{ padding: '0.55rem' }}>{isRtl ? 'الانتهاء' : 'Expires'}</th>
                          <th style={{ padding: '0.55rem' }}>{isRtl ? 'الحالة' : 'Status'}</th>
                          {isLeader && <th style={{ padding: '0.55rem' }}></th>}
                        </tr>
                      </thead>
                      <tbody>
                        {dummyTrials.map((t) => (
                          <tr key={t._id} style={{ borderBottom: '1px solid #f4f4f5', background: isLeader && !t.leaderSeenAt ? '#fffbeb' : 'transparent' }}>
                            <td style={{ padding: '0.55rem', fontWeight: 700 }} dir="ltr">{t.phone}</td>
                            <td style={{ padding: '0.55rem' }}>
                              {t.companyName}
                              {t.isException && <span style={{ marginInlineStart: 6, fontSize: '0.68rem', fontWeight: 800, padding: '0.1rem 0.4rem', borderRadius: '999px', background: '#e4e4e7' }}>{isRtl ? 'استثناء' : 'Exception'}</span>}
                              {isLeader && !t.leaderSeenAt && <span style={{ marginInlineStart: 6, fontSize: '0.68rem', fontWeight: 800, padding: '0.1rem 0.4rem', borderRadius: '999px', background: '#ef4444', color: '#fff' }}>{isRtl ? 'جديد' : 'NEW'}</span>}
                            </td>
                            {isLeader && <td style={{ padding: '0.55rem' }}>{t.createdBy?.fullName || '—'}</td>}
                            <td style={{ padding: '0.55rem' }} dir="ltr">{t.expiresAt ? new Date(t.expiresAt).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '—'}</td>
                            <td style={{ padding: '0.55rem' }}>
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '999px', background: t.trialStatus === 'active' ? '#dcfce7' : t.trialStatus === 'used' ? '#dbeafe' : '#fee2e2', color: t.trialStatus === 'active' ? '#166534' : t.trialStatus === 'used' ? '#1e40af' : '#991b1b' }}>
                                {t.trialStatus === 'active' ? (isRtl ? 'نشط' : 'Active') : t.trialStatus === 'used' ? (isRtl ? 'مُستخدم (انتهى)' : 'Used') : (isRtl ? 'منتهي (لم يُستخدم)' : 'Expired Unused')}
                              </span>
                            </td>
                            {isLeader && (
                              <td style={{ padding: '0.55rem' }}>
                                {t.trialStatus === 'expired' && !t.used && (
                                  <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={() => handleCreateDummyTrial(null, { phone: t.phone, companyName: t.companyName, notes: 'استثناء قائد فريق لرقم لم يُستخدم' })}
                                    style={{ padding: '0.3rem 0.65rem', borderRadius: '6px', border: '1px solid #000', background: '#fff', fontSize: '0.74rem', fontWeight: 800, cursor: 'pointer' }}
                                  >
                                    {isRtl ? 'استثناء جديد (ساعتين)' : 'Re-issue (2h)'}
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 2: ADD / RENEW COMPANY (MANDATORY PHONE CHECK)             */}
            {/* ============================================================== */}
            {activeTab === 'company' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={cardStyle}>
                  <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.08rem', fontWeight: 900 }}>
                    {isRtl ? 'الخطوة 1: التحقق من رقم هاتف الشركة أو مسؤول الموارد البشرية' : 'Step 1: Verify Company / HR Phone Number'}
                  </h2>
                  <p style={{ margin: '0 0 1rem', fontSize: '0.85rem', color: '#52525b' }}>
                    {isRtl
                      ? 'ابحث برقم الهاتف أولاً لتجديد الاشتراك إن كان مسجلاً، أو يمكنك دائماً إنشاء حساب جديد حتى بنفس رقم الهاتف (لأن نفس الشركة قد تمتلك أكثر من اشتراك).'
                      : 'Check by phone number first to renew an existing account, or still create a brand-new account using the same phone number.'}
                  </p>
                  <form onSubmit={handleCheckPhone} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 240px', position: 'relative' }}>
                      <input
                        type="text"
                        dir="ltr"
                        placeholder="010XXXXXXXX"
                        value={lookupPhone}
                        onChange={(e) => setLookupPhone(e.target.value)}
                        style={{ ...inputStyle, fontSize: '1rem', fontWeight: 700 }}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={checkingPhone}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        padding: '0.65rem 1.35rem',
                        borderRadius: '10px',
                        border: 'none',
                        background: '#000000',
                        color: '#ffffff',
                        fontWeight: 800,
                        fontSize: '0.9rem',
                        cursor: 'pointer'
                      }}
                    >
                      <Search size={16} />
                      <span>{checkingPhone ? (isRtl ? 'جاري البحث...' : 'Checking...') : (isRtl ? 'تحقق من الرقم' : 'Check Phone')}</span>
                    </button>
                  </form>
                </div>

                {/* Lookup Results */}
                {phoneResult && (
                  <div style={cardStyle}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                      <div style={{ fontWeight: 900, fontSize: '0.98rem' }}>
                        {phoneResult.exists
                          ? (isRtl ? `تم العثور على (${phoneResult.count}) حساب مطابق لهذا الرقم` : `Found (${phoneResult.count}) matching account(s)`)
                          : (isRtl ? 'لا يوجد حساب مسجل بهذا الرقم — يمكنك إنشاء حساب جديد الآن' : 'No existing account found — you can create a new one')}
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => openAction('new_paid')}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', background: '#000000', color: '#ffffff', fontSize: '0.82rem', fontWeight: 800, cursor: 'pointer' }}
                        >
                          <Plus size={15} />
                          <span>{isRtl ? (phoneResult.exists ? 'إنشاء حساب جديد بنفس الرقم (مدفوع)' : 'إنشاء حساب جديد (مدفوع)') : 'Create New Paid Account'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={freeQuota.remaining <= 0}
                          onClick={() => openAction('new_free')}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', borderRadius: '8px', border: '1.5px solid #000000', background: freeQuota.remaining <= 0 ? '#f4f4f5' : '#ffffff', color: freeQuota.remaining <= 0 ? '#a1a1aa' : '#000000', fontSize: '0.82rem', fontWeight: 800, cursor: freeQuota.remaining <= 0 ? 'not-allowed' : 'pointer' }}
                        >
                          <Gift size={15} />
                          <span>{isRtl ? `طلب حساب مجاني شهر (${freeQuota.remaining}/${freeQuota.limit})` : `Free 1-Mo New (${freeQuota.remaining}/${freeQuota.limit})`}</span>
                        </button>
                      </div>
                    </div>

                    {phoneResult.companies?.length > 0 && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0.85rem' }}>
                        {phoneResult.companies.map((c) => (
                          <div key={c._id} style={{ border: '1.5px solid #e4e4e7', borderRadius: '12px', padding: '1rem', background: '#fafafa' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.45rem' }}>
                              <div>
                                <div style={{ fontWeight: 900, fontSize: '0.96rem' }}>{c.companyName}</div>
                                <div style={{ fontSize: '0.78rem', color: '#52525b' }}>{c.contactPerson} · <span dir="ltr">{c.phone}</span></div>
                              </div>
                              <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '999px', background: c.subscriptionStatus === 'active' ? '#dcfce7' : '#fee2e2', color: c.subscriptionStatus === 'active' ? '#166534' : '#991b1b' }}>
                                {c.subscriptionStatus}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#3f3f46', marginBottom: '0.65rem', lineHeight: 1.6 }}>
                              <div>{isRtl ? 'الباقة:' : 'Plan:'} <strong>{c.subscriptionPlan}</strong> · {isRtl ? 'ينتهي:' : 'Ends:'} <span dir="ltr">{fmtDate(c.subscriptionEndDate)}</span></div>
                              <div>{isRtl ? 'الاستثناءات المجانية آخر سنة:' : 'Free exceptions (1yr):'} <strong>{c.freeExceptionsUsedLastYear} / {c.annualCompanyFreeLimit}</strong></div>
                            </div>
                            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => openAction('renew_paid', c)}
                                style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: 'none', background: '#000', color: '#fff', fontSize: '0.8rem', fontWeight: 800, cursor: 'pointer' }}
                              >
                                {isRtl ? 'تجديد مدفوع' : 'Renew Paid'}
                              </button>
                              <button
                                type="button"
                                disabled={!c.canReceiveFreeException || freeQuota.remaining <= 0}
                                onClick={() => openAction('renew_free', c)}
                                style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: '1.5px solid #000', background: (!c.canReceiveFreeException || freeQuota.remaining <= 0) ? '#f4f4f5' : '#fff', color: (!c.canReceiveFreeException || freeQuota.remaining <= 0) ? '#a1a1aa' : '#000', fontSize: '0.8rem', fontWeight: 800, cursor: (!c.canReceiveFreeException || freeQuota.remaining <= 0) ? 'not-allowed' : 'pointer' }}
                              >
                                {isRtl ? 'طلب تجديد مجاني شهر' : 'Free 1-Mo Renewal'}
                              </button>
                              {c.canResetPassword && (
                                <button
                                  type="button"
                                  disabled={resetBusyId === c._id}
                                  onClick={() => handleResetCompanyPassword(c)}
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.45rem 0.8rem', borderRadius: '8px', border: '1.5px solid #52525b', background: '#fff', color: '#18181b', fontSize: '0.8rem', fontWeight: 800, cursor: 'pointer' }}
                                >
                                  <KeyRound size={13} />
                                  <span>{resetBusyId === c._id ? '...' : (isRtl ? 'إعادة تعيين كلمة المرور' : 'Reset Password')}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Dynamic Action Form */}
                {actionMode && (
                  <form onSubmit={handleSubmitAction} style={{ ...cardStyle, borderColor: '#000000' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 900 }}>
                        {actionMode.kind === 'new_paid' && (isRtl ? 'إنشاء حساب شركة جديد (مدفوع)' : 'Create New Paid Company Account')}
                        {actionMode.kind === 'new_free' && (isRtl ? 'طلب حساب شركة جديد مجاني لمدة شهر (يتطلب موافقة القائد)' : 'Request Free 1-Month New Account')}
                        {actionMode.kind === 'renew_paid' && (isRtl ? `تجديد اشتراك مدفوع: ${actionMode.company?.companyName}` : `Renew Paid: ${actionMode.company?.companyName}`)}
                        {actionMode.kind === 'renew_free' && (isRtl ? `طلب تجديد مجاني شهر: ${actionMode.company?.companyName}` : `Free Renewal: ${actionMode.company?.companyName}`)}
                      </h3>
                      <button type="button" onClick={() => setActionMode(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#71717a', fontWeight: 800 }}>
                        {isRtl ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '0.85rem' }}>
                      {(actionMode.kind === 'new_paid' || actionMode.kind === 'new_free') && (
                        <>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>{isRtl ? 'اسم الشركة / المصنع *' : 'Company Name *'}</label>
                            <input required style={inputStyle} value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>{isRtl ? 'مسؤول التواصل (HR)' : 'Contact Person'}</label>
                            <input style={inputStyle} value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>{isRtl ? 'رقم الهاتف *' : 'Phone *'}</label>
                            <input required dir="ltr" style={inputStyle} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>{isRtl ? 'البريد الإلكتروني (لتسجيل الدخول) *' : 'Login Email *'}</label>
                            <input required type="email" dir="ltr" placeholder="hr@company.com" style={inputStyle} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>{isRtl ? 'المحافظة' : 'Governorate'}</label>
                            <input style={inputStyle} value={form.governorate} onChange={(e) => setForm({ ...form, governorate: e.target.value })} />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>{isRtl ? 'المنطقة' : 'Area'}</label>
                            <input style={inputStyle} value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
                          </div>
                        </>
                      )}

                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>{isRtl ? 'الباقة' : 'Plan'}</label>
                        <select
                          style={inputStyle}
                          value={form.planName}
                          onChange={(e) => {
                            const nextPlan = e.target.value
                            setForm({ ...form, planName: nextPlan, amountEgp: getPlanPrice(nextPlan) })
                          }}
                        >
                          {['Basic', 'Gold', 'Platinum'].map((pKey) => {
                            const lp = livePlans.find((x) => x.planName === pKey)
                            const eff = lp ? Number(lp.effectiveMonthlyPrice ?? lp.priceEgp ?? 0) : 0
                            const base = lp ? Number(lp.priceEgp ?? lp.priceMonthlyEgp ?? 0) : 0
                            const label = isRtl ? PLAN_LABELS[pKey].ar : PLAN_LABELS[pKey].en
                            return (
                              <option key={pKey} value={pKey}>
                                {label}{eff > 0 ? ` — ${eff} ج.م${lp?.isDiscountActive && base > eff ? ` (بدلاً من ${base})` : ''}` : ''}
                              </option>
                            )
                          })}
                        </select>
                      </div>

                      {(actionMode.kind === 'new_paid' || actionMode.kind === 'renew_paid') && (
                        <>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                              {isRtl ? 'قيمة الاشتراك (ج.م) *' : 'Amount (EGP) *'}
                              {getPlanPrice(form.planName) > 0 && (
                                <span style={{ fontWeight: 600, color: '#52525b', marginInlineStart: 6, fontSize: '0.74rem' }}>
                                  ({isRtl ? `الرسمي: ${getPlanPrice(form.planName)} ج.م` : `Official: ${getPlanPrice(form.planName)} EGP`})
                                </span>
                              )}
                            </label>
                            <input required min="1" type="number" style={inputStyle} value={form.amountEgp} onChange={(e) => setForm({ ...form, amountEgp: e.target.value })} />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>{isRtl ? 'مدة الاشتراك (أيام)' : 'Duration (days)'}</label>
                            <input required min="1" type="number" style={inputStyle} value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: e.target.value })} />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>{isRtl ? 'طريقة الدفع' : 'Payment Method'}</label>
                            <select style={inputStyle} value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                              <option value="cash">{isRtl ? 'نقدي (Cash)' : 'Cash'}</option>
                              <option value="instapay">InstaPay</option>
                              <option value="vodafone_cash">{isRtl ? 'فودافون كاش' : 'Vodafone Cash'}</option>
                              <option value="bank_transfer">{isRtl ? 'تحويل بنكي' : 'Bank Transfer'}</option>
                            </select>
                          </div>
                        </>
                      )}

                      {(actionMode.kind === 'new_free' || actionMode.kind === 'renew_free') && (
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                            {isRtl ? 'سبب منح الاشتراك المجاني (مطلوب لاعتماد قائد الفريق) *' : 'Reason for Free 1-Month Exception (required) *'}
                          </label>
                          <textarea
                            required
                            minLength={5}
                            rows={3}
                            style={inputStyle}
                            placeholder={isRtl ? 'اكتب سبباً واضحاً لماذا يستحق العميل شهراً مجانياً...' : 'Explain why this company should receive a free month...'}
                            value={form.reason}
                            onChange={(e) => setForm({ ...form, reason: e.target.value })}
                          />
                        </div>
                      )}
                    </div>

                    <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                      <button type="button" onClick={() => setActionMode(null)} style={{ padding: '0.6rem 1.1rem', borderRadius: '8px', border: '1.5px solid #d4d4d8', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                        {isRtl ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.35rem', borderRadius: '8px', border: 'none', background: '#000', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
                      >
                        <Send size={15} />
                        <span>{submitting ? (isRtl ? 'جاري التنفيذ...' : 'Submitting...') : (isRtl ? 'تأكيد وإرسال' : 'Confirm & Submit')}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* ============================================================== */}
            {/* TAB 3: FREE 1-MONTH EXCEPTIONS                                 */}
            {/* ============================================================== */}
            {activeTab === 'exceptions' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ ...cardStyle, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', background: '#09090b', color: '#ffffff' }}>
                  <div>
                    <div style={{ fontSize: '0.96rem', fontWeight: 900, marginBottom: '0.25rem' }}>
                      {isRtl ? `رصيدك الشهري للاستثناءات المجانية: ${freeQuota.remaining} من ${freeQuota.limit} متبقي` : `Monthly Free Exceptions: ${freeQuota.remaining} of ${freeQuota.limit} remaining`}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#d4d4d8' }}>
                      {isRtl
                        ? `القواعد: حد أقصى ${cfg.monthlyFreeExceptionsLimit} استثناء/شهر لكل مندوب، و${cfg.annualCompanyFreeLimit} مرات/سنة لكل حساب شركة، ويتطلب موافقة قائد الفريق قبل التفعيل.`
                        : `Rules: Max ${cfg.monthlyFreeExceptionsLimit}/month per rep, ${cfg.annualCompanyFreeLimit}/year per company, requires Team Leader approval first.`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('company')}
                    style={{ padding: '0.55rem 1rem', borderRadius: '8px', border: 'none', background: '#ffffff', color: '#000000', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
                  >
                    {isRtl ? 'طلب استثناء جديد' : 'New Request'}
                  </button>
                </div>

                <div style={cardStyle}>
                  <h3 style={{ margin: '0 0 0.85rem', fontSize: '0.98rem', fontWeight: 900 }}>
                    {isLeader ? (isRtl ? 'طلبات الاستثناء المجاني الخاصة بفريقك' : 'Team Free Exception Requests') : (isRtl ? 'سجل طلباتي المجانية' : 'My Free Exception Requests')}
                  </h3>
                  {freeRequests.length === 0 ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: '#71717a' }}>
                      {isRtl ? 'لا توجد طلبات استثناء مجاني حالياً.' : 'No free exception requests yet.'}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                      {freeRequests.map((req) => (
                        <div key={req._id} style={{ border: '1.5px solid #e4e4e7', borderRadius: '12px', padding: '1rem', background: req.status === 'pending' ? '#fffbeb' : '#fafafa' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 900, fontSize: '0.95rem' }}>{req.targetCompanyName}</span>
                                <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '999px', background: '#e4e4e7', color: '#18181b' }}>
                                  {req.requestType === 'renewal' ? (isRtl ? 'تجديد مجاني' : 'Free Renewal') : (isRtl ? 'حساب جديد مجاني' : 'Free New Account')}
                                </span>
                                <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '999px', background: '#e4e4e7' }}>
                                  {req.planName}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.8rem', color: '#52525b', marginTop: '0.25rem' }}>
                                <span dir="ltr">{req.targetCompanyPhone}</span> · {isRtl ? 'مقدم الطلب:' : 'By:'} <strong>{req.requestedByUserId?.fullName || '—'}</strong> · <span dir="ltr">{req.cairoDate}</span>
                              </div>
                              <div style={{ marginTop: '0.45rem', fontSize: '0.84rem', background: '#ffffff', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
                                <strong>{isRtl ? 'السبب:' : 'Reason:'}</strong> {req.reason}
                              </div>
                              {req.reviewNotes && (
                                <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: '#52525b' }}>
                                  <strong>{isRtl ? 'ملاحظة المراجع:' : 'Review note:'}</strong> {req.reviewNotes}
                                </div>
                              )}
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  fontSize: '0.76rem',
                                  fontWeight: 800,
                                  padding: '0.25rem 0.65rem',
                                  borderRadius: '999px',
                                  background: req.status === 'approved' ? '#dcfce7' : req.status === 'rejected' ? '#fee2e2' : '#fef3c7',
                                  color: req.status === 'approved' ? '#166534' : req.status === 'rejected' ? '#991b1b' : '#92400e'
                                }}
                              >
                                {req.status === 'approved' && <CheckCircle2 size={13} />}
                                {req.status === 'rejected' && <XCircle size={13} />}
                                {req.status === 'pending' && <Clock size={13} />}
                                <span>
                                  {req.status === 'approved' ? (isRtl ? 'معتمد ومفعّل' : 'Approved') : req.status === 'rejected' ? (isRtl ? 'مرفوض' : 'Rejected') : (isRtl ? 'بانتظار موافقة القائد' : 'Pending Approval')}
                                </span>
                              </span>

                              {isLeader && req.status === 'pending' && (
                                <div style={{ display: 'flex', gap: '0.4rem' }}>
                                  <button
                                    type="button"
                                    onClick={() => { setReviewingReq({ req, action: 'approve' }); setReviewNotes('') }}
                                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.4rem 0.8rem', borderRadius: '8px', border: 'none', background: '#16a34a', color: '#fff', fontSize: '0.8rem', fontWeight: 800, cursor: 'pointer' }}
                                  >
                                    <ShieldCheck size={14} />
                                    <span>{isRtl ? 'اعتماد' : 'Approve'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => { setReviewingReq({ req, action: 'reject' }); setReviewNotes('') }}
                                    style={{ padding: '0.4rem 0.8rem', borderRadius: '8px', border: '1px solid #ef4444', background: '#fff', color: '#dc2626', fontSize: '0.8rem', fontWeight: 800, cursor: 'pointer' }}
                                  >
                                    {isRtl ? 'رفض' : 'Reject'}
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* Review Confirmation Modal (Team Leader) */}
        {reviewingReq && (
          <div onClick={() => setReviewingReq(null)} style={{ position: 'fixed', inset: 0, zIndex: 1500, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            <div onClick={(e) => e.stopPropagation()} style={{ ...cardStyle, width: '100%', maxWidth: 440 }}>
              <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.05rem', fontWeight: 900 }}>
                {reviewingReq.action === 'approve'
                  ? (isRtl ? 'اعتماد وتفعيل الاشتراك المجاني لمدة شهر' : 'Approve & Activate Free Month')
                  : (isRtl ? 'رفض طلب الاشتراك المجاني' : 'Reject Free Exception Request')}
              </h3>
              <p style={{ margin: '0 0 0.85rem', fontSize: '0.85rem', color: '#52525b' }}>
                {reviewingReq.req.targetCompanyName} ({reviewingReq.req.targetCompanyPhone})
              </p>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                {isRtl ? 'ملاحظات المراجعة (اختياري)' : 'Review Notes (optional)'}
              </label>
              <textarea
                rows={3}
                style={inputStyle}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setReviewingReq(null)} style={{ padding: '0.5rem 0.95rem', borderRadius: '8px', border: '1px solid #d4d4d8', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleReviewFree(reviewingReq.req._id, reviewingReq.action)}
                  style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: reviewingReq.action === 'approve' ? '#16a34a' : '#dc2626', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
                >
                  {submitting ? '...' : (reviewingReq.action === 'approve' ? (isRtl ? 'تأكيد الاعتماد' : 'Confirm Approve') : (isRtl ? 'تأكيد الرفض' : 'Confirm Reject'))}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
