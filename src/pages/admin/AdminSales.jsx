import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  TrendingDown,
  TrendingUp,
  Unlock,
  UserMinus,
  UserPlus,
  Users,
  XCircle
} from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { salesApi } from '../../api/sales.api'
import { sanitizePlainText, sanitizePhoneInput } from '../../utils/sanitize'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

const PERIOD_OPTIONS = [
  { key: 'daily', ar: 'يومي', en: 'Daily' },
  { key: 'weekly', ar: 'أسبوعي', en: 'Weekly' },
  { key: 'monthly', ar: 'شهري', en: 'Monthly' },
  { key: 'quarterly', ar: 'ربع سنوي', en: 'Quarterly' },
  { key: 'yearly', ar: 'سنوي', en: 'Yearly' }
]

const fmtEgp = (n) => `${Number(n || 0).toLocaleString('en-US')} ج.م`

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
        gap: '0.25rem',
        padding: '0.25rem 0.55rem',
        borderRadius: '6px',
        border: '1px solid #d4d4d8',
        background: copied ? '#000' : '#fff',
        color: copied ? '#fff' : '#18181b',
        fontSize: '0.72rem',
        fontWeight: 700,
        cursor: 'pointer'
      }}
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      <span>{copied ? (isRtl ? 'تم' : 'Copied') : (isRtl ? 'نسخ' : 'Copy')}</span>
    </button>
  )
}

export default function AdminSales() {
  const { isRtl } = useLanguage()

  const [tab, setTab] = useState('analytics') // analytics | teams | approvals | settings
  const [period, setPeriod] = useState('monthly')
  const [referenceDate, setReferenceDate] = useState('')
  const [teamFilter, setTeamFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [analytics, setAnalytics] = useState(null)
  const [teams, setTeams] = useState([])
  const [leads, setLeads] = useState([])
  const [leadStatusFilter, setLeadStatusFilter] = useState('')
  const [leadForm, setLeadForm] = useState({
    companyName: '',
    contactPerson: '',
    phone: '',
    email: '',
    governorate: 'الشرقية',
    area: 'العاشر من رمضان',
    suggestedPlan: 'Basic',
    assignedToUserId: '',
    notes: ''
  })
  const [freeRequests, setFreeRequests] = useState([])
  const [dummyTrials, setDummyTrials] = useState([])
  const [passwordResets, setPasswordResets] = useState([])
  const [configForm, setConfigForm] = useState({
    commissionRatePct: 10,
    tlTeamOverrideRatePct: 10,
    tlSoloBonusRatePct: 10,
    agentMonthlyTargetEgp: 10000,
    netGiftEgp: 5000,
    monthlyFreeExceptionsLimit: 2,
    annualCompanyFreeLimit: 2
  })

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ type: '', text: '' })
  const [credBanner, setCredBanner] = useState(null)

  // Modals
  const [newTeamModal, setNewTeamModal] = useState(false)
  const [newTeamForm, setNewTeamForm] = useState({ name: '', notes: '' })
  const [memberModal, setMemberModal] = useState(null) // { teamId, teamName, role }
  const [memberForm, setMemberForm] = useState({ fullName: '', email: '', phone: '', password: '' })
  const [reviewModal, setReviewModal] = useState(null) // { req, action }
  const [reviewNotes, setReviewNotes] = useState('')

  const notify = useCallback((text, type = 'success') => {
    setToast({ text, type })
    setTimeout(() => setToast({ text: '', type: '' }), 4500)
  }, [])

  const loadAll = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true)
    else setLoading(true)
    try {
      const [aRes, tRes, rRes, cRes, lRes, dRes, prRes] = await Promise.all([
        salesApi.getAnalytics({
          period,
          ...(referenceDate ? { referenceDate } : {}),
          ...(teamFilter ? { teamId: teamFilter } : {})
        }),
        salesApi.listTeams(),
        salesApi.listFreeRequests({
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(teamFilter ? { teamId: teamFilter } : {})
        }),
        salesApi.getConfig(),
        salesApi.listLeads({
          ...(leadStatusFilter ? { status: leadStatusFilter } : {}),
          ...(teamFilter ? { teamId: teamFilter } : {})
        }),
        salesApi.listDummyTrials({
          ...(teamFilter ? { teamId: teamFilter } : {})
        }),
        salesApi.listPasswordResets({
          ...(teamFilter ? { teamId: teamFilter } : {})
        })
      ])
      setAnalytics(aRes.data?.data || null)
      setTeams(tRes.data?.data || [])
      setFreeRequests(rRes.data?.data || [])
      setLeads(lRes.data?.data || [])
      setDummyTrials(dRes.data?.data || [])
      setPasswordResets(prRes.data?.data || [])
      if (cRes.data?.data) {
        const cfg = cRes.data.data
        setConfigForm({
          commissionRatePct: cfg.commissionRatePct ?? 10,
          tlTeamOverrideRatePct: cfg.tlTeamOverrideRatePct ?? 10,
          tlSoloBonusRatePct: cfg.tlSoloBonusRatePct ?? 10,
          agentMonthlyTargetEgp: cfg.agentMonthlyTargetEgp ?? 10000,
          netGiftEgp: cfg.netGiftEgp ?? 5000,
          monthlyFreeExceptionsLimit: cfg.monthlyFreeExceptionsLimit ?? 2,
          annualCompanyFreeLimit: cfg.annualCompanyFreeLimit ?? 2
        })
      }
    } catch (err) {
      notify(err.response?.data?.message || (isRtl ? 'تعذر تحميل بيانات المبيعات' : 'Failed to load sales data'), 'error')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [period, referenceDate, teamFilter, statusFilter, leadStatusFilter, notify, isRtl])

  useEffect(() => {
    loadAll(false)
  }, [loadAll])

  const pendingCount = useMemo(() => freeRequests.filter((r) => r.status === 'pending').length, [freeRequests])
  const activeLeadsCount = useMemo(() => leads.filter((l) => l.status === 'assigned').length, [leads])
  const allSalesMembers = useMemo(() => {
    const out = []
    for (const t of teams) {
      if (t.teamLeaderId) out.push({ ...t.teamLeaderId, teamName: t.name, roleLabel: isRtl ? 'قائد فريق' : 'Leader' })
      for (const m of (t.memberIds || [])) out.push({ ...m, teamName: t.name, roleLabel: isRtl ? 'مندوب' : 'Agent' })
    }
    return out
  }, [teams, isRtl])

  const handleSendLead = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await salesApi.createLead({
        ...leadForm,
        companyName: sanitizePlainText(leadForm.companyName, 140),
        contactPerson: sanitizePlainText(leadForm.contactPerson, 120),
        phone: sanitizePhoneInput(leadForm.phone, 20),
        email: sanitizePlainText(leadForm.email, 160),
        governorate: sanitizePlainText(leadForm.governorate, 80),
        area: sanitizePlainText(leadForm.area, 100),
        notes: sanitizePlainText(leadForm.notes, 400)
      })
      notify(isRtl ? 'تم إرسال بيانات الشركة إلى عضو المبيعات بنجاح!' : 'Lead sent to sales member!')
      setLeadForm({
        companyName: '',
        contactPerson: '',
        phone: '',
        email: '',
        governorate: 'الشرقية',
        area: 'العاشر من رمضان',
        suggestedPlan: 'Basic',
        assignedToUserId: '',
        notes: ''
      })
      await loadAll(true)
    } catch (err) {
      notify(err.response?.data?.message || 'Error', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleCancelLead = async (leadId) => {
    try {
      await salesApi.cancelLead(leadId)
      notify(isRtl ? 'تم إلغاء البيانات المرسلة.' : 'Lead cancelled.')
      await loadAll(true)
    } catch (err) {
      notify(err.response?.data?.message || 'Error', 'error')
    }
  }
  const maxDailySales = useMemo(() => {
    const arr = analytics?.dailyBreakdown || []
    return Math.max(1, ...arr.map((d) => d.paidSales || 0))
  }, [analytics])

  const bestDay = useMemo(() => {
    const arr = analytics?.dailyBreakdown || []
    if (!arr.length) return null
    return arr.reduce((best, cur) => (cur.paidSales > best.paidSales ? cur : best), arr[0])
  }, [analytics])

  // Team actions
  const handleCreateTeam = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await salesApi.createTeam({
        name: sanitizePlainText(newTeamForm.name, 100),
        notes: sanitizePlainText(newTeamForm.notes, 400)
      })
      notify(isRtl ? 'تم إنشاء فريق المبيعات بنجاح.' : 'Sales team created.')
      setNewTeamModal(false)
      setNewTeamForm({ name: '', notes: '' })
      await loadAll(true)
    } catch (err) {
      notify(err.response?.data?.message || 'Error', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleTeam = async (team) => {
    try {
      await salesApi.updateTeam(team._id, { isActive: !team.isActive })
      notify(team.isActive ? (isRtl ? 'تم تعطيل الفريق' : 'Team disabled') : (isRtl ? 'تم تفعيل الفريق' : 'Team enabled'))
      await loadAll(true)
    } catch (err) {
      notify(err.response?.data?.message || 'Error', 'error')
    }
  }

  const handleDeleteTeam = async (teamId) => {
    if (!window.confirm(isRtl ? 'هل تريد حذف هذا الفريق الفارغ؟' : 'Delete this empty team?')) return
    try {
      await salesApi.deleteTeam(teamId)
      notify(isRtl ? 'تم حذف الفريق.' : 'Team deleted.')
      await loadAll(true)
    } catch (err) {
      notify(err.response?.data?.message || 'Error', 'error')
    }
  }

  const handleCreateMember = async (e) => {
    e.preventDefault()
    if (!memberModal) return
    setSaving(true)
    try {
      const res = await salesApi.createMember(memberModal.teamId, {
        ...memberForm,
        role: memberModal.role
      })
      const data = res.data?.data
      setCredBanner({
        title: `${data.user.fullName} (${data.user.role === 'sales_leader' ? (isRtl ? 'قائد فريق' : 'Leader') : (isRtl ? 'مندوب' : 'Agent')})`,
        email: data.user.email,
        phone: data.user.phone,
        tempPassword: data.tempPassword
      })
      notify(isRtl ? 'تم إضافة عضو المبيعات بنجاح.' : 'Member added.')
      setMemberModal(null)
      setMemberForm({ fullName: '', email: '', phone: '', password: '' })
      await loadAll(true)
    } catch (err) {
      notify(err.response?.data?.message || 'Error', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleMemberStatus = async (member, accountStatus) => {
    try {
      await salesApi.updateMember(member._id, { accountStatus })
      notify(isRtl ? 'تم تحديث حالة الحساب.' : 'Status updated.')
      await loadAll(true)
    } catch (err) {
      notify(err.response?.data?.message || 'Error', 'error')
    }
  }

  const handleResetMemberPassword = async (member) => {
    try {
      const res = await salesApi.updateMember(member._id, { resetPassword: true })
      const pwd = res.data?.data?.tempPassword
      setCredBanner({
        title: `${member.fullName} — ${isRtl ? 'كلمة مرور جديدة' : 'New Password'}`,
        email: member.email,
        phone: member.phone,
        tempPassword: pwd
      })
      notify(isRtl ? 'تم إعادة تعيين كلمة المرور.' : 'Password reset.')
    } catch (err) {
      notify(err.response?.data?.message || 'Error', 'error')
    }
  }

  const handleRemoveMember = async (teamId, member) => {
    if (!window.confirm(isRtl ? `إزالة ${member.fullName} من الفريق وتعطيل حسابه؟` : `Remove ${member.fullName} from team?`)) return
    try {
      await salesApi.removeMember(teamId, member._id)
      notify(isRtl ? 'تمت إزالة العضو من الفريق.' : 'Member removed.')
      await loadAll(true)
    } catch (err) {
      notify(err.response?.data?.message || 'Error', 'error')
    }
  }

  const handleReviewFree = async (reqId, action) => {
    setSaving(true)
    try {
      const res = await salesApi.reviewFreeRequest(reqId, { action, reviewNotes })
      const data = res.data?.data
      if (data?.credentials) {
        setCredBanner({
          title: data.company?.companyName || '',
          ...data.credentials
        })
      }
      notify(action === 'approve' ? (isRtl ? 'تم الاعتماد وتفعيل شهر مجاني.' : 'Approved.') : (isRtl ? 'تم الرفض.' : 'Rejected.'))
      setReviewModal(null)
      setReviewNotes('')
      await loadAll(true)
    } catch (err) {
      notify(err.response?.data?.message || 'Error', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveConfig = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await salesApi.updateConfig(configForm)
      notify(isRtl ? 'تم حفظ إعدادات العمولات والمكافآت بنجاح!' : 'Commission settings saved!')
      await loadAll(true)
    } catch (err) {
      notify(err.response?.data?.message || 'Error', 'error')
    } finally {
      setSaving(false)
    }
  }

  const cardStyle = {
    background: '#ffffff',
    border: '1.5px solid #e4e4e7',
    borderRadius: '14px',
    padding: '1.15rem 1.25rem'
  }

  const inputStyle = {
    width: '100%',
    padding: '0.58rem 0.85rem',
    border: '1.5px solid #d4d4d8',
    borderRadius: '10px',
    fontSize: '0.88rem',
    background: '#ffffff',
    color: '#09090b'
  }

  const avgDeal = analytics?.totals?.deals ? Math.round(analytics.totals.paidSales / analytics.totals.deals) : 0

  return (
    <div style={{ padding: 'clamp(1.25rem, 2.5vw, 2rem) clamp(1rem, 2.5vw, 1.75rem) 3.5rem', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Toast */}
      {toast.text && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            insetInlineEnd: 24,
            zIndex: 2100,
            padding: '0.85rem 1.2rem',
            borderRadius: '12px',
            background: toast.type === 'error' ? '#991b1b' : '#000000',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '0.88rem',
            boxShadow: '0 10px 26px rgba(0,0,0,0.25)'
          }}
        >
          {toast.text}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 'clamp(1.35rem, 2.8vw, 1.8rem)', fontWeight: 900 }}>
            {isRtl ? 'إدارة فرق المبيعات والعمولات' : 'Sales Teams & Commissions'}
          </h1>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem', color: '#52525b' }}>
            {isRtl
              ? 'كل فريق يتكون من قائد فريق (1) + مناديب مبيعات (3) — تحليلات يومية وأسبوعية وشهرية وربع سنوية وسنوية مع مقارنة الفترات.'
              : 'Each team holds 1 Team Leader + 3 Sales Agents — daily, weekly, monthly, quarterly & yearly analytics with period comparisons.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadAll(true)}
          disabled={refreshing}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.58rem 1rem', borderRadius: '10px', border: '1.5px solid #d4d4d8', background: '#fff', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer' }}
        >
          <RefreshCw size={15} className={refreshing ? 'spin' : ''} />
          <span>{isRtl ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {/* Credentials Banner */}
      {credBanner && (
        <div style={{ ...cardStyle, background: '#09090b', color: '#fff', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.85rem' }}>
            <div>
              <div style={{ fontWeight: 900, marginBottom: '0.4rem' }}>🔑 {credBanner.title}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.84rem' }}>
                {credBanner.email && <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: '#a1a1aa' }}>Email:</span><code dir="ltr">{credBanner.email}</code><CopyButton text={credBanner.email} isRtl={isRtl} /></div>}
                {credBanner.phone && <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: '#a1a1aa' }}>Phone:</span><code dir="ltr">{credBanner.phone}</code><CopyButton text={credBanner.phone} isRtl={isRtl} /></div>}
                {credBanner.tempPassword && <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: '#a1a1aa' }}>Password:</span><code dir="ltr" style={{ color: '#fef08a', fontWeight: 900 }}>{credBanner.tempPassword}</code><CopyButton text={credBanner.tempPassword} isRtl={isRtl} /></div>}
              </div>
            </div>
            <button type="button" onClick={() => setCredBanner(null)} style={{ padding: '0.3rem 0.7rem', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700 }}>
              {isRtl ? 'إغلاق' : 'Close'}
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        {[
          { id: 'analytics', icon: BarChart3, label: isRtl ? 'التحليلات والأداء' : 'Analytics & Insights' },
          { id: 'teams', icon: Users, label: isRtl ? `الفرق والأعضاء (${teams.length})` : `Teams & Members (${teams.length})` },
          { id: 'leads', icon: Send, label: isRtl ? 'إرسال بيانات للمبيعات' : 'Send Leads', badge: activeLeadsCount },
          { id: 'trials', icon: Clock, label: isRtl ? `الحسابات التجريبية (${dummyTrials.length})` : `Dummy Trials (${dummyTrials.length})` },
          { id: 'approvals', icon: Gift, label: isRtl ? 'اعتماد الاستثناءات المجانية' : 'Free Exception Approvals', badge: pendingCount },
          { id: 'settings', icon: Settings, label: isRtl ? 'إعدادات العمولات والمكافآت' : 'Commission Settings' }
        ].map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.65rem 1.1rem',
                borderRadius: '10px',
                border: active ? '1.5px solid #000' : '1.5px solid #d4d4d8',
                background: active ? '#000' : '#fff',
                color: active ? '#fff' : '#18181b',
                fontWeight: 800,
                fontSize: '0.86rem',
                cursor: 'pointer'
              }}
            >
              <Icon size={16} />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span style={{ fontSize: '0.7rem', fontWeight: 900, padding: '0.1rem 0.45rem', borderRadius: '999px', background: '#ef4444', color: '#fff' }}>
                  {item.badge}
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
          {/* ================================================================ */}
          {/* TAB 1: ANALYTICS & INSIGHTS                                      */}
          {/* ================================================================ */}
          {tab === 'analytics' && analytics && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Controls */}
              <div style={{ ...cardStyle, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {PERIOD_OPTIONS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => setPeriod(p.key)}
                      style={{
                        padding: '0.42rem 0.85rem',
                        borderRadius: '8px',
                        border: period === p.key ? '1.5px solid #000' : '1.5px solid #e4e4e7',
                        background: period === p.key ? '#000' : '#fafafa',
                        color: period === p.key ? '#fff' : '#18181b',
                        fontSize: '0.82rem',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                    >
                      {isRtl ? p.ar : p.en}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.55rem' }}>
                  <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', minWidth: 160, padding: '0.4rem 0.65rem', fontSize: '0.82rem' }}>
                    <option value="">{isRtl ? 'كل الفرق' : 'All Teams'}</option>
                    {teams.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                  </select>
                  <input type="date" value={referenceDate} onChange={(e) => setReferenceDate(e.target.value)} style={{ ...inputStyle, width: 'auto', padding: '0.4rem 0.65rem', fontSize: '0.82rem' }} />
                  <span style={{ fontSize: '0.76rem', color: '#52525b', fontWeight: 700 }} dir="ltr">{analytics.label} vs {analytics.prevLabel}</span>
                </div>
              </div>

              {/* Totals KPIs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 205px), 1fr))', gap: '0.9rem' }}>
                <div style={cardStyle}>
                  <div style={{ fontSize: '0.76rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'إجمالي المبيعات المدفوعة' : 'Total Paid Sales'}</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0.3rem 0' }}>{fmtEgp(analytics.totals?.paidSales)}</div>
                  <DeltaBadge pct={analytics.comparison?.paidSalesDeltaPct} isRtl={isRtl} />
                </div>
                <div style={cardStyle}>
                  <div style={{ fontSize: '0.76rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'الصفقات المدفوعة' : 'Paid Deals'}</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0.3rem 0' }}>{analytics.totals?.deals || 0}</div>
                  <DeltaBadge pct={analytics.comparison?.dealsDeltaPct} isRtl={isRtl} />
                </div>
                <div style={cardStyle}>
                  <div style={{ fontSize: '0.76rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'جديد / تجديد / مجاني' : 'New / Renewal / Free'}</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 900, margin: '0.3rem 0' }}>
                    {analytics.totals?.newAccounts || 0} / {analytics.totals?.renewals || 0} / {analytics.totals?.freeDeals || 0}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#52525b' }}>{isRtl ? `متوسط الصفقة: ${fmtEgp(avgDeal)}` : `Avg deal: ${fmtEgp(avgDeal)}`}</div>
                </div>
                <div style={{ ...cardStyle, background: '#000', color: '#fff' }}>
                  <div style={{ fontSize: '0.76rem', opacity: 0.78, fontWeight: 700 }}>{isRtl ? 'إجمالي العمولات والمكافآت' : 'Total Commissions & Gifts'}</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0.3rem 0' }}>{fmtEgp(analytics.totals?.payout)}</div>
                  <div style={{ fontSize: '0.73rem', color: '#d4d4d8' }}>
                    {bestDay ? (isRtl ? `أفضل يوم: ${bestDay.date} (${fmtEgp(bestDay.paidSales)})` : `Best day: ${bestDay.date} (${fmtEgp(bestDay.paidSales)})`) : '—'}
                  </div>
                </div>
              </div>

              {/* Daily Breakdown Chart */}
              {(analytics.dailyBreakdown || []).length > 0 && (
                <div style={cardStyle}>
                  <h3 style={{ margin: '0 0 0.85rem', fontSize: '0.96rem', fontWeight: 900 }}>
                    {isRtl ? 'توزيع المبيعات اليومية' : 'Daily Sales Insights'}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem', height: 155, overflowX: 'auto', paddingBottom: '0.5rem' }}>
                    {analytics.dailyBreakdown.map((d) => {
                      const h = Math.max(8, Math.round((d.paidSales / maxDailySales) * 115))
                      return (
                        <div key={d.date} title={`${d.date}: ${fmtEgp(d.paidSales)} (${d.deals})`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 46, flex: '1 0 46px' }}>
                          <div style={{ fontSize: '0.67rem', fontWeight: 800, color: '#3f3f46', marginBottom: 4 }}>{Math.round(d.paidSales)}</div>
                          <div style={{ width: '70%', maxWidth: 38, height: h, background: '#000', borderRadius: '6px 6px 0 0' }} />
                          <div style={{ fontSize: '0.66rem', color: '#71717a', marginTop: 4 }} dir="ltr">{d.date.slice(5)}</div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Per-Team Performance Breakdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {(analytics.teams || []).map((t) => (
                  <div key={t._id} style={cardStyle}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.95rem', paddingBottom: '0.7rem', borderBottom: '1px solid #e4e4e7' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900 }}>{t.name}</h3>
                        <div style={{ fontSize: '0.78rem', color: '#52525b', marginTop: 2 }}>
                          {isRtl ? `مبيعات المناديب: ${fmtEgp(t.agentsPaidSales)} · إجمالي الفريق: ${fmtEgp(t.totalTeamPaidSales)} · المستحقات: ${fmtEgp(t.totalCommissionsAndGifts)}` : `Agents: ${fmtEgp(t.agentsPaidSales)} · Total: ${fmtEgp(t.totalTeamPaidSales)} · Payout: ${fmtEgp(t.totalCommissionsAndGifts)}`}
                        </div>
                      </div>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, padding: '0.2rem 0.6rem', borderRadius: '999px', background: t.allAgentsHitTarget ? '#dcfce7' : '#f4f4f5', color: t.allAgentsHitTarget ? '#166534' : '#52525b' }}>
                        {t.allAgentsHitTarget ? (isRtl ? 'كل المناديب حققوا التارجت ✓' : 'All Agents Hit Target ✓') : (isRtl ? 'بانتظار إكمال التارجت' : 'Target In Progress')}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '0.8rem' }}>
                      {/* Leader Card */}
                      {t.leader && (
                        <div style={{ border: '1.5px solid #000', borderRadius: '12px', padding: '0.9rem', background: '#09090b', color: '#fff' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                            <span style={{ fontWeight: 900, fontSize: '0.9rem' }}>{t.leader.fullName}</span>
                            <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '0.12rem 0.45rem', borderRadius: '999px', background: '#fff', color: '#000' }}>{isRtl ? 'قائد فريق' : 'Leader'}</span>
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#d4d4d8', marginBottom: '0.35rem' }}>
                            {isRtl ? `عمولة الفريق (${configForm.tlTeamOverrideRatePct}%): ${fmtEgp(t.leader.teamOverrideCommission)}` : `Override: ${fmtEgp(t.leader.teamOverrideCommission)}`}
                          </div>
                          <div style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 4, color: t.leader.currentMonthUnlocked ? '#86efac' : '#fca5a5', marginBottom: '0.3rem' }}>
                            {t.leader.currentMonthUnlocked ? <Unlock size={12} /> : <Lock size={12} />}
                            <span>
                              {t.leader.currentMonthUnlocked
                                ? (isRtl ? `مبيعاته محتسبة: ${fmtEgp(t.leader.ownCountedSales)}` : `Counted solo: ${fmtEgp(t.leader.ownCountedSales)}`)
                                : (isRtl ? `غير محتسبة: ${fmtEgp(t.leader.ownUncountedSales)}` : `Uncounted: ${fmtEgp(t.leader.ownUncountedSales)}`)}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.74rem', color: (t.leader.netGiftEarned || 0) > 0 ? '#86efac' : '#a1a1aa', marginBottom: '0.35rem', fontWeight: 700 }}>
                            {(t.leader.netGiftEarned || 0) > 0
                              ? (isRtl ? `🎁 مكافأة صافية: ${fmtEgp(t.leader.netGiftEarned)}` : `🎁 Net gift: ${fmtEgp(t.leader.netGiftEarned)}`)
                              : (isRtl ? `مكافأة الهدف: ${fmtEgp(0)}` : `Net gift: ${fmtEgp(0)}`)}
                          </div>
                          <div style={{ fontWeight: 900, fontSize: '1.08rem', borderTop: '1px solid #27272a', paddingTop: '0.4rem' }}>
                            {isRtl ? 'الإجمالي: ' : 'Total: '}{fmtEgp(t.leader.totalEarnings)}
                          </div>
                        </div>
                      )}

                      {/* Agent Cards */}
                      {(t.agents || []).map((a) => (
                        <div key={a._id} style={{ border: '1.5px solid #e4e4e7', borderRadius: '12px', padding: '0.9rem', background: '#fafafa' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                            <span style={{ fontWeight: 900, fontSize: '0.9rem' }}>{a.fullName}</span>
                            <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.12rem 0.45rem', borderRadius: '999px', background: a.targetAchieved ? '#dcfce7' : '#e4e4e7', color: a.targetAchieved ? '#166534' : '#3f3f46' }}>
                              {a.targetPct}%
                            </span>
                          </div>
                          <div style={{ fontSize: '1.08rem', fontWeight: 900 }}>{fmtEgp(a.paidSales)}</div>
                          <div style={{ fontSize: '0.74rem', color: '#52525b', margin: '0.25rem 0' }}>
                            {a.paidDeals} {isRtl ? 'صفقة' : 'deals'} · {a.freeDeals} {isRtl ? 'مجاني' : 'free'}
                          </div>
                          <div style={{ fontSize: '0.75rem', borderTop: '1px solid #e4e4e7', paddingTop: '0.35rem', fontWeight: 700 }}>
                            {fmtEgp(a.baseCommission)} + {fmtEgp(a.netGiftEarned)} = <strong>{fmtEgp(a.totalEarnings)}</strong>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Full Sales Ledger */}
              <div style={{ ...cardStyle, overflowX: 'auto' }}>
                <h3 style={{ margin: '0 0 0.85rem', fontSize: '0.96rem', fontWeight: 900 }}>
                  {isRtl ? 'سجل كافة المبيعات والعمليات' : 'Complete Sales Ledger'}
                </h3>
                {(analytics.sales || []).length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#71717a' }}>
                    {isRtl ? 'لا توجد عمليات مسجلة في هذه الفترة.' : 'No sales recorded in this period.'}
                  </div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1.5px solid #e4e4e7', textAlign: isRtl ? 'right' : 'left', color: '#52525b' }}>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'التاريخ' : 'Date'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الشركة' : 'Company'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الهاتف' : 'Phone'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'المسؤول' : 'Rep'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'النوع' : 'Type'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الباقة' : 'Plan'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'القيمة' : 'Amount'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.sales.map((s) => (
                        <tr key={s._id} style={{ borderBottom: '1px solid #f4f4f5' }}>
                          <td style={{ padding: '0.55rem' }} dir="ltr">{s.cairoDate}</td>
                          <td style={{ padding: '0.55rem', fontWeight: 700 }}>{s.companyName}</td>
                          <td style={{ padding: '0.55rem' }} dir="ltr">{s.companyPhone}</td>
                          <td style={{ padding: '0.55rem' }}>{s.salesUserId?.fullName || '—'}</td>
                          <td style={{ padding: '0.55rem' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '999px', background: s.paymentType === 'free_exception' ? '#fef3c7' : '#f4f4f5', color: s.paymentType === 'free_exception' ? '#92400e' : '#18181b' }}>
                              {s.paymentType === 'free_exception' ? (isRtl ? 'استثناء مجاني' : 'Free') : s.saleType === 'renewal' ? (isRtl ? 'تجديد' : 'Renewal') : (isRtl ? 'جديد' : 'New')}
                            </span>
                          </td>
                          <td style={{ padding: '0.55rem' }}>{s.planName}</td>
                          <td style={{ padding: '0.55rem', fontWeight: 800 }}>{s.paymentType === 'free_exception' ? (isRtl ? 'مجاني' : 'Free') : fmtEgp(s.amountEgp)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 2: TEAMS & MEMBERS (1 LEADER + 3 AGENTS = 4)                 */}
          {/* ================================================================ */}
          {tab === 'teams' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setNewTeamModal(true)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.62rem 1.15rem', borderRadius: '10px', border: 'none', background: '#000', color: '#fff', fontWeight: 800, fontSize: '0.86rem', cursor: 'pointer' }}
                >
                  <Plus size={16} />
                  <span>{isRtl ? 'إنشاء فريق مبيعات جديد' : 'Create Sales Team'}</span>
                </button>
              </div>

              {teams.length === 0 ? (
                <div style={{ ...cardStyle, textAlign: 'center', padding: '3rem', color: '#71717a' }}>
                  {isRtl ? 'لا توجد فرق مبيعات حتى الآن. ابدأ بإنشاء أول فريق (1 قائد + 3 مناديب).' : 'No sales teams yet. Create your first 4-person team.'}
                </div>
              ) : (
                teams.map((team) => {
                  const agentSlots = [0, 1, 2].map((i) => team.memberIds?.[i] || null)
                  return (
                    <div key={team._id} style={cardStyle}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', paddingBottom: '0.7rem', borderBottom: '1px solid #e4e4e7' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 900 }}>{team.name}</h3>
                            <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '999px', background: team.isActive ? '#dcfce7' : '#fee2e2', color: team.isActive ? '#166534' : '#991b1b' }}>
                              {team.isActive ? (isRtl ? 'نشط' : 'Active') : (isRtl ? 'معطل' : 'Disabled')}
                            </span>
                          </div>
                          {team.notes && <div style={{ fontSize: '0.8rem', color: '#52525b', marginTop: 2 }}>{team.notes}</div>}
                        </div>
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <button type="button" onClick={() => handleToggleTeam(team)} style={{ padding: '0.38rem 0.75rem', borderRadius: '8px', border: '1px solid #d4d4d8', background: '#fff', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                            {team.isActive ? (isRtl ? 'تعطيل' : 'Disable') : (isRtl ? 'تفعيل' : 'Enable')}
                          </button>
                          <button type="button" onClick={() => handleDeleteTeam(team._id)} style={{ padding: '0.38rem 0.65rem', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }} title={isRtl ? 'حذف الفريق الفارغ' : 'Delete empty team'}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* 4-Slot Layout: 1 Team Leader + 3 Sales Agents */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 245px), 1fr))', gap: '0.8rem' }}>
                        {/* Slot 1: Team Leader */}
                        <div style={{ border: team.teamLeaderId ? '1.5px solid #000' : '1.5px dashed #a1a1aa', borderRadius: '12px', padding: '0.95rem', background: team.teamLeaderId ? '#09090b' : '#fafafa', color: team.teamLeaderId ? '#fff' : '#09090b' }}>
                          <div style={{ fontSize: '0.7rem', fontWeight: 800, opacity: 0.75, marginBottom: '0.4rem' }}>{isRtl ? 'المقعد 1 — قائد الفريق (Team Leader)' : 'Slot 1 — Team Leader'}</div>
                          {team.teamLeaderId ? (
                            <>
                              <div style={{ fontWeight: 900, fontSize: '0.94rem' }}>{team.teamLeaderId.fullName}</div>
                              <div style={{ fontSize: '0.76rem', color: '#d4d4d8', marginTop: 2 }} dir="ltr">{team.teamLeaderId.phone || team.teamLeaderId.email}</div>
                              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.65rem' }}>
                                <button type="button" onClick={() => handleResetMemberPassword(team.teamLeaderId)} style={{ padding: '0.28rem 0.5rem', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                  <KeyRound size={11} /> {isRtl ? 'كلمة مرور' : 'Reset'}
                                </button>
                                <button type="button" onClick={() => handleMemberStatus(team.teamLeaderId, team.teamLeaderId.accountStatus === 'active' ? 'suspended' : 'active')} style={{ padding: '0.28rem 0.5rem', borderRadius: '6px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                                  {team.teamLeaderId.accountStatus === 'active' ? (isRtl ? 'إيقاف' : 'Suspend') : (isRtl ? 'تفعيل' : 'Activate')}
                                </button>
                                <button type="button" onClick={() => handleRemoveMember(team._id, team.teamLeaderId)} style={{ padding: '0.28rem 0.5rem', borderRadius: '6px', border: '1px solid #ef4444', background: 'transparent', color: '#fca5a5', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                  <UserMinus size={11} /> {isRtl ? 'إزالة' : 'Remove'}
                                </button>
                              </div>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => { setMemberModal({ teamId: team._id, teamName: team.name, role: 'sales_leader' }); setMemberForm({ fullName: '', email: '', phone: '', password: '' }) }}
                              style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1.5px solid #000', background: '#fff', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}
                            >
                              <UserPlus size={15} /> {isRtl ? 'إضافة قائد الفريق' : 'Add Team Leader'}
                            </button>
                          )}
                        </div>

                        {/* Slots 2-4: Sales Agents */}
                        {agentSlots.map((agent, idx) => (
                          <div key={idx} style={{ border: agent ? '1.5px solid #e4e4e7' : '1.5px dashed #d4d4d8', borderRadius: '12px', padding: '0.95rem', background: '#fafafa' }}>
                            <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#71717a', marginBottom: '0.4rem' }}>{isRtl ? `المقعد ${idx + 2} — مندوب مبيعات` : `Slot ${idx + 2} — Sales Agent`}</div>
                            {agent ? (
                              <>
                                <div style={{ fontWeight: 900, fontSize: '0.94rem' }}>{agent.fullName}</div>
                                <div style={{ fontSize: '0.76rem', color: '#52525b', marginTop: 2 }} dir="ltr">{agent.phone || agent.email}</div>
                                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.65rem' }}>
                                  <button type="button" onClick={() => handleResetMemberPassword(agent)} style={{ padding: '0.28rem 0.5rem', borderRadius: '6px', border: '1px solid #d4d4d8', background: '#fff', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                    <KeyRound size={11} /> {isRtl ? 'كلمة مرور' : 'Reset'}
                                  </button>
                                  <button type="button" onClick={() => handleMemberStatus(agent, agent.accountStatus === 'active' ? 'suspended' : 'active')} style={{ padding: '0.28rem 0.5rem', borderRadius: '6px', border: '1px solid #d4d4d8', background: '#fff', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                                    {agent.accountStatus === 'active' ? (isRtl ? 'إيقاف' : 'Suspend') : (isRtl ? 'تفعيل' : 'Activate')}
                                  </button>
                                  <button type="button" onClick={() => handleRemoveMember(team._id, agent)} style={{ padding: '0.28rem 0.5rem', borderRadius: '6px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                    <UserMinus size={11} /> {isRtl ? 'إزالة' : 'Remove'}
                                  </button>
                                </div>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => { setMemberModal({ teamId: team._id, teamName: team.name, role: 'sales_agent' }); setMemberForm({ fullName: '', email: '', phone: '', password: '' }) }}
                                style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #d4d4d8', background: '#fff', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}
                              >
                                <UserPlus size={15} /> {isRtl ? 'إضافة مندوب' : 'Add Sales Agent'}
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 3: FREE EXCEPTION APPROVALS                                  */}
          {/* ================================================================ */}
          {tab === 'approvals' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ ...cardStyle, display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', minWidth: 160 }}>
                  <option value="">{isRtl ? 'كل الحالات' : 'All Statuses'}</option>
                  <option value="pending">{isRtl ? 'معلق' : 'Pending'}</option>
                  <option value="approved">{isRtl ? 'معتمد' : 'Approved'}</option>
                  <option value="rejected">{isRtl ? 'مرفوض' : 'Rejected'}</option>
                </select>
                <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', minWidth: 160 }}>
                  <option value="">{isRtl ? 'كل الفرق' : 'All Teams'}</option>
                  {teams.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
              </div>

              <div style={cardStyle}>
                {freeRequests.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#71717a' }}>
                    {isRtl ? 'لا توجد طلبات مطابقة.' : 'No matching requests.'}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                    {freeRequests.map((req) => (
                      <div key={req._id} style={{ border: '1.5px solid #e4e4e7', borderRadius: '12px', padding: '1rem', background: req.status === 'pending' ? '#fffbeb' : '#fafafa' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 900 }}>{req.targetCompanyName}</span>
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.12rem 0.5rem', borderRadius: '999px', background: '#e4e4e7' }}>
                                {req.requestType === 'renewal' ? (isRtl ? 'تجديد' : 'Renewal') : (isRtl ? 'جديد' : 'New')} · {req.planName}
                              </span>
                              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#52525b' }}>{req.teamId?.name || ''}</span>
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#52525b', marginTop: 4 }}>
                              <span dir="ltr">{req.targetCompanyPhone}</span> · {isRtl ? 'بواسطة:' : 'By:'} <strong>{req.requestedByUserId?.fullName || '—'}</strong> · <span dir="ltr">{req.cairoDate}</span>
                            </div>
                            <div style={{ marginTop: '0.4rem', fontSize: '0.84rem', background: '#fff', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
                              <strong>{isRtl ? 'السبب:' : 'Reason:'}</strong> {req.reason}
                            </div>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.45rem' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.74rem', fontWeight: 800, padding: '0.2rem 0.6rem', borderRadius: '999px', background: req.status === 'approved' ? '#dcfce7' : req.status === 'rejected' ? '#fee2e2' : '#fef3c7', color: req.status === 'approved' ? '#166534' : req.status === 'rejected' ? '#991b1b' : '#92400e' }}>
                              {req.status === 'approved' && <CheckCircle2 size={13} />}
                              {req.status === 'rejected' && <XCircle size={13} />}
                              {req.status === 'pending' && <Clock size={13} />}
                              <span>{req.status === 'approved' ? (isRtl ? 'معتمد' : 'Approved') : req.status === 'rejected' ? (isRtl ? 'مرفوض' : 'Rejected') : (isRtl ? 'معلق' : 'Pending')}</span>
                            </span>
                            {req.status === 'pending' && (
                              <div style={{ display: 'flex', gap: '0.4rem' }}>
                                <button type="button" onClick={() => { setReviewModal({ req, action: 'approve' }); setReviewNotes('') }} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '0.38rem 0.78rem', borderRadius: '8px', border: 'none', background: '#16a34a', color: '#fff', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer' }}>
                                  <ShieldCheck size={14} /> {isRtl ? 'اعتماد' : 'Approve'}
                                </button>
                                <button type="button" onClick={() => { setReviewModal({ req, action: 'reject' }); setReviewNotes('') }} style={{ padding: '0.38rem 0.78rem', borderRadius: '8px', border: '1px solid #ef4444', background: '#fff', color: '#dc2626', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer' }}>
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

          {/* ================================================================ */}
          {/* TAB: SEND COMPANY LEADS TO SALES MEMBERS (SUPER ADMIN ONLY)      */}
          {/* ================================================================ */}
          {tab === 'leads' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <form onSubmit={handleSendLead} style={cardStyle}>
                <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.02rem', fontWeight: 900 }}>
                  {isRtl ? 'إرسال بيانات شركة لعضو مبيعات محدد' : 'Send Company Lead to a Sales Member'}
                </h3>
                <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: '#52525b' }}>
                  {isRtl
                    ? 'اختر المندوب أو قائد الفريق وأرسل له بيانات العميل — بمجرد إنشائه للحساب أو التجديد، تُحسب الصفقة تلقائياً ضمن هدفه وعمولته. لا يمكن لقائد الفريق تحويل الحساب لشخص آخر.'
                    : 'Assign lead data directly to a sales member — once they create or renew the account, it automatically counts toward their target & commission.'}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 215px), 1fr))', gap: '0.8rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'إرسال إلى عضو المبيعات *' : 'Assign To Member *'}</label>
                    <select required style={inputStyle} value={leadForm.assignedToUserId} onChange={(e) => setLeadForm({ ...leadForm, assignedToUserId: e.target.value })}>
                      <option value="">{isRtl ? 'اختر مندوباً أو قائد فريق...' : 'Select sales member...'}</option>
                      {allSalesMembers.map((m) => (
                        <option key={m._id} value={m._id}>{m.fullName} — {m.roleLabel} ({m.teamName})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'اسم الشركة / المصنع *' : 'Company Name *'}</label>
                    <input required style={inputStyle} value={leadForm.companyName} onChange={(e) => setLeadForm({ ...leadForm, companyName: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'مسؤول التواصل (HR)' : 'Contact Person'}</label>
                    <input style={inputStyle} value={leadForm.contactPerson} onChange={(e) => setLeadForm({ ...leadForm, contactPerson: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'رقم الهاتف المصري *' : 'Phone *'}</label>
                    <input required dir="ltr" placeholder="010XXXXXXXX" style={inputStyle} value={leadForm.phone} onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'البريد الإلكتروني (اختياري)' : 'Email'}</label>
                    <input type="email" dir="ltr" style={inputStyle} value={leadForm.email} onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'الباقة المقترحة' : 'Suggested Plan'}</label>
                    <select style={inputStyle} value={leadForm.suggestedPlan} onChange={(e) => setLeadForm({ ...leadForm, suggestedPlan: e.target.value })}>
                      <option value="Basic">Basic</option>
                      <option value="Gold">Gold</option>
                      <option value="Platinum">Platinum</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'المحافظة' : 'Governorate'}</label>
                    <input style={inputStyle} value={leadForm.governorate} onChange={(e) => setLeadForm({ ...leadForm, governorate: e.target.value })} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'المنطقة' : 'Area'}</label>
                    <input style={inputStyle} value={leadForm.area} onChange={(e) => setLeadForm({ ...leadForm, area: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'ملاحظات للمندوب (اختياري)' : 'Notes for rep'}</label>
                    <textarea rows={2} style={inputStyle} value={leadForm.notes} onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.9rem' }}>
                  <button type="submit" disabled={saving || allSalesMembers.length === 0} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.62rem 1.3rem', borderRadius: '10px', border: 'none', background: '#000', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                    <Send size={15} />
                    <span>{saving ? (isRtl ? 'جاري الإرسال...' : 'Sending...') : (isRtl ? 'إرسال البيانات' : 'Send Lead')}</span>
                  </button>
                </div>
              </form>

              <div style={{ ...cardStyle, overflowX: 'auto' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', marginBottom: '0.85rem' }}>
                  <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 900 }}>{isRtl ? 'سجل البيانات المرسلة' : 'Sent Leads History'}</h3>
                  <select value={leadStatusFilter} onChange={(e) => setLeadStatusFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', minWidth: 150, padding: '0.38rem 0.65rem' }}>
                    <option value="">{isRtl ? 'كل الحالات' : 'All Statuses'}</option>
                    <option value="assigned">{isRtl ? 'قيد المتابعة' : 'Assigned'}</option>
                    <option value="converted">{isRtl ? 'تم التحويل' : 'Converted'}</option>
                    <option value="cancelled">{isRtl ? 'ملغى' : 'Cancelled'}</option>
                  </select>
                </div>
                {leads.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#71717a' }}>{isRtl ? 'لا توجد بيانات مرسلة بعد.' : 'No leads sent yet.'}</div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1.5px solid #e4e4e7', textAlign: isRtl ? 'right' : 'left', color: '#52525b' }}>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الشركة' : 'Company'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الهاتف' : 'Phone'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'المندوب' : 'Member'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الفريق' : 'Team'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الباقة' : 'Plan'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الحالة' : 'Status'}</th>
                        <th style={{ padding: '0.55rem' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {leads.map((l) => (
                        <tr key={l._id} style={{ borderBottom: '1px solid #f4f4f5' }}>
                          <td style={{ padding: '0.55rem', fontWeight: 700 }}>{l.companyName}</td>
                          <td style={{ padding: '0.55rem' }} dir="ltr">{l.phone}</td>
                          <td style={{ padding: '0.55rem' }}>{l.assignedToUserId?.fullName || '—'}</td>
                          <td style={{ padding: '0.55rem' }}>{l.teamId?.name || '—'}</td>
                          <td style={{ padding: '0.55rem' }}>{l.suggestedPlan}</td>
                          <td style={{ padding: '0.55rem' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '999px', background: l.status === 'converted' ? '#dcfce7' : l.status === 'cancelled' ? '#fee2e2' : '#fef3c7', color: l.status === 'converted' ? '#166534' : l.status === 'cancelled' ? '#991b1b' : '#92400e' }}>
                              {l.status === 'converted' ? (isRtl ? 'تم البيع ✓' : 'Converted ✓') : l.status === 'cancelled' ? (isRtl ? 'ملغى' : 'Cancelled') : (isRtl ? 'قيد المتابعة' : 'Assigned')}
                            </span>
                          </td>
                          <td style={{ padding: '0.55rem' }}>
                            {l.status === 'assigned' && (
                              <button type="button" onClick={() => handleCancelLead(l._id)} style={{ padding: '0.28rem 0.65rem', borderRadius: '6px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>
                                {isRtl ? 'إلغاء' : 'Cancel'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB: DUMMY 2-HOUR 1-USE TRIAL ACCOUNTS AUDIT                     */}
          {/* ================================================================ */}
          {tab === 'trials' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div style={{ ...cardStyle, overflowX: 'auto' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', marginBottom: '0.85rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 900 }}>{isRtl ? 'سجل الحسابات التجريبية (استخدام واحد خلال ساعتين)' : 'Dummy Trial Accounts (1 Use / 2 Hours)'}</h3>
                    <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#52525b' }}>
                      {isRtl ? '1 مرة سنوياً لكل رقم هاتف — الاستثناء متاح لقائد الفريق فقط إذا لم يُستخدم الحساب السابق.' : 'Max 1/year per phone — Team Leader exception only allowed if prior trial was unused.'}
                    </p>
                  </div>
                  <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', minWidth: 160, padding: '0.38rem 0.65rem' }}>
                    <option value="">{isRtl ? 'كل الفرق' : 'All Teams'}</option>
                    {teams.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                  </select>
                </div>
                {dummyTrials.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#71717a' }}>{isRtl ? 'لا توجد حسابات تجريبية حتى الآن.' : 'No dummy trials yet.'}</div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1.5px solid #e4e4e7', textAlign: isRtl ? 'right' : 'left', color: '#52525b' }}>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الهاتف' : 'Phone'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الشركة' : 'Company'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'أنشأه' : 'Created By'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الفريق' : 'Team'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الانتهاء' : 'Expires'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الحالة' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dummyTrials.map((t) => (
                        <tr key={t._id} style={{ borderBottom: '1px solid #f4f4f5' }}>
                          <td style={{ padding: '0.55rem', fontWeight: 700 }} dir="ltr">{t.phone}</td>
                          <td style={{ padding: '0.55rem' }}>
                            {t.companyName}
                            {t.isException && <span style={{ marginInlineStart: 6, fontSize: '0.68rem', fontWeight: 800, padding: '0.1rem 0.4rem', borderRadius: '999px', background: '#e4e4e7' }}>{isRtl ? 'استثناء قائد' : 'TL Exception'}</span>}
                          </td>
                          <td style={{ padding: '0.55rem' }}>{t.createdBy?.fullName || '—'}</td>
                          <td style={{ padding: '0.55rem' }}>{t.team?.name || '—'}</td>
                          <td style={{ padding: '0.55rem' }} dir="ltr">{t.expiresAt ? new Date(t.expiresAt).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '—'}</td>
                          <td style={{ padding: '0.55rem' }}>
                            <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '999px', background: t.trialStatus === 'active' ? '#dcfce7' : t.trialStatus === 'used' ? '#dbeafe' : '#fee2e2', color: t.trialStatus === 'active' ? '#166534' : t.trialStatus === 'used' ? '#1e40af' : '#991b1b' }}>
                              {t.trialStatus === 'active' ? (isRtl ? 'نشط' : 'Active') : t.trialStatus === 'used' ? (isRtl ? 'مُستخدم ✓' : 'Used ✓') : (isRtl ? 'منتهي (لم يُستخدم)' : 'Expired Unused')}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div style={{ ...cardStyle, overflowX: 'auto' }}>
                <h3 style={{ margin: '0 0 0.85rem', fontSize: '1rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <KeyRound size={16} />
                  <span>{isRtl ? `سجل إعادة تعيين كلمات مرور الشركات (${passwordResets.length})` : `Sales Company Password Resets (${passwordResets.length})`}</span>
                </h3>
                {passwordResets.length === 0 ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', color: '#71717a' }}>{isRtl ? 'لا توجد عمليات إعادة تعيين مسجلة.' : 'No password resets yet.'}</div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1.5px solid #e4e4e7', textAlign: isRtl ? 'right' : 'left', color: '#52525b' }}>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الشركة' : 'Company'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الهاتف' : 'Phone'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'قام بالتعيين' : 'Reset By'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'الفريق' : 'Team'}</th>
                        <th style={{ padding: '0.55rem' }}>{isRtl ? 'التوقيت' : 'Date & Time'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {passwordResets.map((r) => (
                        <tr key={r._id} style={{ borderBottom: '1px solid #f4f4f5' }}>
                          <td style={{ padding: '0.55rem', fontWeight: 700 }}>{r.companyName}</td>
                          <td style={{ padding: '0.55rem' }} dir="ltr">{r.companyPhone}</td>
                          <td style={{ padding: '0.55rem' }}>{r.resetByUserId?.fullName || '—'}</td>
                          <td style={{ padding: '0.55rem' }}>{r.teamId?.name || '—'}</td>
                          <td style={{ padding: '0.55rem' }} dir="ltr">{r.createdAt ? new Date(r.createdAt).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 4: COMMISSION & RULES SETTINGS                               */}
          {/* ================================================================ */}
          {tab === 'settings' && (
            <form onSubmit={handleSaveConfig} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '1.1rem' }}>
              <div style={cardStyle}>
                <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 900 }}>
                  {isRtl ? 'إعدادات العمولات والمكافآت والقيود' : 'Commission, Target & Free Exception Rules'}
                </h3>
                <div style={{ display: 'grid', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'نسبة عمولة المندوب (%)' : 'Agent Commission Rate (%)'}</label>
                    <input type="number" min="0" max="100" step="0.5" style={inputStyle} value={configForm.commissionRatePct} onChange={(e) => setConfigForm({ ...configForm, commissionRatePct: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'نسبة عمولة قائد الفريق على مبيعات فريقه (%)' : 'Team Leader Override Rate (%)'}</label>
                    <input type="number" min="0" max="100" step="0.5" style={inputStyle} value={configForm.tlTeamOverrideRatePct} onChange={(e) => setConfigForm({ ...configForm, tlTeamOverrideRatePct: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'نسبة عمولة قائد الفريق على مبيعاته الشخصية بعد تحقق التارجت (%)' : 'Leader Solo Bonus Rate After Unlock (%)'}</label>
                    <input type="number" min="0" max="100" step="0.5" style={inputStyle} value={configForm.tlSoloBonusRatePct} onChange={(e) => setConfigForm({ ...configForm, tlSoloBonusRatePct: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'الهدف الشهري لكل مندوب (ج.م)' : 'Agent Monthly Target (EGP)'}</label>
                    <input type="number" min="0" style={inputStyle} value={configForm.agentMonthlyTargetEgp} onChange={(e) => setConfigForm({ ...configForm, agentMonthlyTargetEgp: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'المكافأة الصافية الشهرية عند تحقيق الهدف (ج.م)' : 'Monthly Net Gift Bonus (EGP)'}</label>
                    <input type="number" min="0" style={inputStyle} value={configForm.netGiftEgp} onChange={(e) => setConfigForm({ ...configForm, netGiftEgp: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'الحد الشهري للاستثناءات المجانية لكل مندوب' : 'Monthly Free Exceptions Per Rep'}</label>
                    <input type="number" min="0" style={inputStyle} value={configForm.monthlyFreeExceptionsLimit} onChange={(e) => setConfigForm({ ...configForm, monthlyFreeExceptionsLimit: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'الحد السنوي للاشتراكات المجانية لكل شركة' : 'Annual Free Limit Per Company'}</label>
                    <input type="number" min="0" style={inputStyle} value={configForm.annualCompanyFreeLimit} onChange={(e) => setConfigForm({ ...configForm, annualCompanyFreeLimit: Number(e.target.value) })} />
                  </div>
                </div>
                <button type="submit" disabled={saving} style={{ marginTop: '1.1rem', width: '100%', padding: '0.7rem', borderRadius: '10px', border: 'none', background: '#000', color: '#fff', fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer' }}>
                  {saving ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ الإعدادات' : 'Save Settings')}
                </button>
              </div>

              <div style={{ ...cardStyle, background: '#09090b', color: '#fff', height: 'fit-content' }}>
                <h3 style={{ margin: '0 0 0.85rem', fontSize: '1rem', fontWeight: 900 }}>
                  {isRtl ? 'معاينة حسابية مباشرة للقواعد الحالية' : 'Live Rules Preview'}
                </h3>
                <div style={{ fontSize: '0.86rem', lineHeight: 1.85, color: '#e4e4e7' }}>
                  <div>• {isRtl ? `عندما يحقق المندوب هدفه (${fmtEgp(configForm.agentMonthlyTargetEgp)}):` : `When an agent hits target (${fmtEgp(configForm.agentMonthlyTargetEgp)}):`}</div>
                  <div style={{ paddingInlineStart: '1rem', color: '#86efac', fontWeight: 800 }}>
                    {isRtl
                      ? `عمولة: ${fmtEgp(Math.round(configForm.agentMonthlyTargetEgp * configForm.commissionRatePct / 100))} + مكافأة صافية: ${fmtEgp(configForm.netGiftEgp)} = ${fmtEgp(Math.round(configForm.agentMonthlyTargetEgp * configForm.commissionRatePct / 100) + Number(configForm.netGiftEgp))}`
                      : `Comm: ${fmtEgp(Math.round(configForm.agentMonthlyTargetEgp * configForm.commissionRatePct / 100))} + Gift: ${fmtEgp(configForm.netGiftEgp)} = ${fmtEgp(Math.round(configForm.agentMonthlyTargetEgp * configForm.commissionRatePct / 100) + Number(configForm.netGiftEgp))}`}
                  </div>
                  <div style={{ marginTop: '0.6rem' }}>• {isRtl ? `قائد الفريق يحصل على ${configForm.tlTeamOverrideRatePct}% على إجمالي مبيعات الـ 3 مناديب.` : `Team Leader earns ${configForm.tlTeamOverrideRatePct}% on all 3 agents' paid sales.`}</div>
                  <div>• {isRtl ? `عند تحقيق كل مناديب الفريق لهدفهم الشهري: يحصل قائد الفريق أيضاً على المكافأة الصافية (${fmtEgp(configForm.netGiftEgp)}) وتُحتسب مبيعاته الشخصية بـ ${configForm.tlSoloBonusRatePct}%.` : `When all agents hit target: the Team Leader also unlocks the ${fmtEgp(configForm.netGiftEgp)} net gift and earns ${configForm.tlSoloBonusRatePct}% on his own sales.`}</div>
                  <div>• {isRtl ? `كل مندوب له ${configForm.monthlyFreeExceptionsLimit} استثناءات مجانية شهرياً (بحد أقصى ${configForm.annualCompanyFreeLimit} مرات/سنة لنفس الشركة) وبموافقة القائد.` : `Each rep gets ${configForm.monthlyFreeExceptionsLimit} free 1-month exceptions/month (max ${configForm.annualCompanyFreeLimit}/year per company), requiring TL approval.`}</div>
                </div>
              </div>
            </form>
          )}
        </>
      )}

      {/* Create Team Modal */}
      {newTeamModal && (
        <div onClick={() => setNewTeamModal(false)} style={{ position: 'fixed', inset: 0, zIndex: 1500, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <form onSubmit={handleCreateTeam} onClick={(e) => e.stopPropagation()} style={{ ...cardStyle, width: '100%', maxWidth: 420 }}>
            <h3 style={{ margin: '0 0 0.85rem', fontWeight: 900 }}>{isRtl ? 'إنشاء فريق مبيعات جديد' : 'Create Sales Team'}</h3>
            <div style={{ marginBottom: '0.75rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'اسم الفريق *' : 'Team Name *'}</label>
              <input required style={inputStyle} value={newTeamForm.name} onChange={(e) => setNewTeamForm({ ...newTeamForm, name: e.target.value })} />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'ملاحظات (اختياري)' : 'Notes (optional)'}</label>
              <textarea rows={2} style={inputStyle} value={newTeamForm.notes} onChange={(e) => setNewTeamForm({ ...newTeamForm, notes: e.target.value })} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={() => setNewTeamModal(false)} style={{ padding: '0.5rem 0.9rem', borderRadius: '8px', border: '1px solid #d4d4d8', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>{isRtl ? 'إلغاء' : 'Cancel'}</button>
              <button type="submit" disabled={saving} style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: '#000', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>{saving ? '...' : (isRtl ? 'إنشاء' : 'Create')}</button>
            </div>
          </form>
        </div>
      )}

      {/* Add Member Modal */}
      {memberModal && (
        <div onClick={() => setMemberModal(null)} style={{ position: 'fixed', inset: 0, zIndex: 1500, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <form onSubmit={handleCreateMember} onClick={(e) => e.stopPropagation()} style={{ ...cardStyle, width: '100%', maxWidth: 440 }}>
            <h3 style={{ margin: '0 0 0.25rem', fontWeight: 900 }}>
              {memberModal.role === 'sales_leader' ? (isRtl ? 'إضافة قائد فريق' : 'Add Team Leader') : (isRtl ? 'إضافة مندوب مبيعات' : 'Add Sales Agent')}
            </h3>
            <p style={{ margin: '0 0 0.9rem', fontSize: '0.82rem', color: '#52525b' }}>{memberModal.teamName}</p>
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'الاسم الكامل *' : 'Full Name *'}</label>
                <input required style={inputStyle} value={memberForm.fullName} onChange={(e) => setMemberForm({ ...memberForm, fullName: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'رقم الهاتف المصري' : 'Phone'}</label>
                <input dir="ltr" placeholder="010XXXXXXXX" style={inputStyle} value={memberForm.phone} onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'البريد الإلكتروني' : 'Email'}</label>
                <input type="email" dir="ltr" style={inputStyle} value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>{isRtl ? 'كلمة المرور (اتركه فارغاً للتوليد التلقائي)' : 'Password (leave blank to auto-generate)'}</label>
                <input type="text" dir="ltr" style={inputStyle} value={memberForm.password} onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
              <button type="button" onClick={() => setMemberModal(null)} style={{ padding: '0.5rem 0.9rem', borderRadius: '8px', border: '1px solid #d4d4d8', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>{isRtl ? 'إلغاء' : 'Cancel'}</button>
              <button type="submit" disabled={saving} style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: '#000', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>{saving ? '...' : (isRtl ? 'إضافة الحساب' : 'Add Member')}</button>
            </div>
          </form>
        </div>
      )}

      {/* Review Free Request Modal */}
      {reviewModal && (
        <div onClick={() => setReviewModal(null)} style={{ position: 'fixed', inset: 0, zIndex: 1500, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ ...cardStyle, width: '100%', maxWidth: 430 }}>
            <h3 style={{ margin: '0 0 0.4rem', fontWeight: 900 }}>
              {reviewModal.action === 'approve' ? (isRtl ? 'اعتماد وتفعيل شهر مجاني' : 'Approve Free Month') : (isRtl ? 'رفض طلب الاستثناء المجاني' : 'Reject Request')}
            </h3>
            <p style={{ margin: '0 0 0.8rem', fontSize: '0.84rem', color: '#52525b' }}>{reviewModal.req.targetCompanyName}</p>
            <textarea rows={3} style={inputStyle} placeholder={isRtl ? 'ملاحظات المراجعة (اختياري)...' : 'Review notes (optional)...'} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.9rem' }}>
              <button type="button" onClick={() => setReviewModal(null)} style={{ padding: '0.5rem 0.9rem', borderRadius: '8px', border: '1px solid #d4d4d8', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>{isRtl ? 'إلغاء' : 'Cancel'}</button>
              <button type="button" disabled={saving} onClick={() => handleReviewFree(reviewModal.req._id, reviewModal.action)} style={{ padding: '0.5rem 1.1rem', borderRadius: '8px', border: 'none', background: reviewModal.action === 'approve' ? '#16a34a' : '#dc2626', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                {saving ? '...' : (reviewModal.action === 'approve' ? (isRtl ? 'تأكيد الاعتماد' : 'Confirm Approve') : (isRtl ? 'تأكيد الرفض' : 'Confirm Reject'))}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
