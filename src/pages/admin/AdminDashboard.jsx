import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Layers,
  Link2,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Users
} from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { adminApi } from '../../api/admin.api'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

export default function AdminDashboard() {
  const { isRtl } = useLanguage()
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight

  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const fetchMetrics = useCallback((isManual = false) => {
    if (isManual) setRefreshing(true)
    else setLoading(true)
    setError('')

    adminApi.getDashboard()
      .then((res) => setMetrics(res.data?.data || {}))
      .catch((err) => {
        setError(err.response?.data?.message || (isRtl ? 'تعذر تحميل مؤشرات لوحة التحكم' : 'Failed to load dashboard metrics'))
      })
      .finally(() => {
        setLoading(false)
        setRefreshing(false)
      })
  }, [isRtl])

  useEffect(() => {
    fetchMetrics(false)
  }, [fetchMetrics])

  if (loading) {
    return (
      <div style={{ padding: '5rem 1rem', display: 'flex', justifyContent: 'center' }}>
        <LoadingSpinner />
      </div>
    )
  }

  const pendingCompanies = metrics?.pendingCompanies ?? 0
  const pendingReports = metrics?.pendingReports ?? 0
  const pendingRecommendations = metrics?.pendingRecommendations ?? 0
  const unreadNotifications = metrics?.unreadNotifications ?? 0

  const actionItems = [
    {
      id: 'companies',
      count: pendingCompanies,
      title: isRtl ? 'شركات بانتظار الاعتماد' : 'Pending Companies',
      desc: isRtl ? 'مراجعة وتفعيل حسابات المصانع الجديدة' : 'Verify & approve new employers',
      to: '/admin/companies?status=Pending',
      icon: Building2,
      tone: '#d97706',
      bg: '#fffbeb',
      border: '#fde68a'
    },
    {
      id: 'notifications',
      count: unreadNotifications,
      title: isRtl ? 'تنبيهات وتعارضات غير مقروءة' : 'Unread Alerts & Conflicts',
      desc: isRtl ? 'مراجعة تعارضات الأرقام وسلاسل الترشيح' : 'Review phone conflicts & chains',
      to: '/admin/notifications',
      icon: Bell,
      tone: '#dc2626',
      bg: '#fef2f2',
      border: '#fecaca'
    },
    {
      id: 'recommendations',
      count: pendingRecommendations,
      title: isRtl ? 'طلبات ترشيح معلقة' : 'Pending Nominations',
      desc: isRtl ? 'فرز واعتماد قوائم الترشيح الجديدة' : 'Review submitted referral lists',
      to: '/admin/recommendations',
      icon: FileCheck,
      tone: '#2563eb',
      bg: '#eff6ff',
      border: '#bfdbfe'
    },
    {
      id: 'reports',
      count: pendingReports,
      title: isRtl ? 'بلاغات مفتوحة' : 'Open Reports',
      desc: isRtl ? 'معالجة ملاحظات الشركات على المرشحين' : 'Resolve company feedback reports',
      to: '/admin/reports',
      icon: AlertCircle,
      tone: '#7c3aed',
      bg: '#f5f3ff',
      border: '#ddd6fe'
    }
  ]

  const totalPendingActions = actionItems.reduce((sum, item) => sum + item.count, 0)

  const kpis = [
    {
      title: isRtl ? 'إجمالي المرشحين' : 'Total Candidates',
      value: metrics?.totalCandidates ?? 0,
      meta: isRtl ? `+${metrics?.candidatesToday ?? 0} اليوم` : `+${metrics?.candidatesToday ?? 0} today`,
      icon: Users,
      link: '/admin/candidates'
    },
    {
      title: isRtl ? 'متاحون للعمل الآن' : 'Available Now',
      value: metrics?.availableCandidates ?? 0,
      meta: isRtl ? 'جاهزون للتوظيف الفوري' : 'Ready to hire',
      icon: CheckCircle2,
      link: '/admin/candidates?availability=Available'
    },
    {
      title: isRtl ? 'الشركات والمصانع' : 'Companies',
      value: metrics?.totalCompanies ?? 0,
      meta: isRtl ? `+${metrics?.companiesToday ?? 0} اليوم` : `+${metrics?.companiesToday ?? 0} today`,
      icon: Building2,
      link: '/admin/companies'
    },
    {
      title: isRtl ? 'اشتراكات نشطة' : 'Active Subscriptions',
      value: metrics?.activeSubscriptions ?? 0,
      meta: isRtl ? `${metrics?.approvedCompanies ?? 0} شركة معتمدة` : `${metrics?.approvedCompanies ?? 0} approved`,
      icon: ShieldCheck,
      link: '/admin/companies'
    },
    {
      title: isRtl ? 'المسميات الوظيفية' : 'Active Job Titles',
      value: metrics?.totalJobs ?? 0,
      meta: isRtl ? `${metrics?.totalCategories ?? 0} قطاع وظيفي` : `${metrics?.totalCategories ?? 0} categories`,
      icon: Briefcase,
      link: '/admin/jobs'
    },
    {
      title: isRtl ? 'طلبات التوظيف' : 'Recruitment Requests',
      value: metrics?.totalRequests ?? 0,
      meta: isRtl ? 'إجمالي طلبات الشركات' : 'Total company requests',
      icon: FileText,
      link: '/admin/recruitment-requests'
    }
  ]

  const ecosystemModules = [
    { to: '/admin/search', icon: Search, title: isRtl ? 'البحث عن مرشحين' : 'Search Candidates', desc: isRtl ? 'واجهة البحث المطابقة لباقة Platinum' : 'Exact Platinum search view', tag: 'Platinum' },
    { to: '/admin/cart', icon: ShoppingCart, title: isRtl ? 'سلة المرشحين' : 'Candidate Cart', desc: isRtl ? 'تجميع وتصدير متعدد التخصصات' : 'Multi-title export cart', tag: 'Platinum' },
    { to: '/admin/browse', icon: Sparkles, title: isRtl ? 'تصفح VIP المباشر' : 'VIP Browse', desc: isRtl ? 'استعراض بطاقات المرشحين فرادى' : '1-by-1 candidate browsing', tag: 'Platinum' },
    { to: '/admin/sales', icon: TrendingUp, title: isRtl ? 'فرق المبيعات والعمولات' : 'Sales Teams', desc: isRtl ? 'إدارة الفرق والأداء والموافقات المجانية' : 'Teams, targets, commissions & approvals', tag: 'New' },
    { to: '/admin/job-links', icon: Link2, title: isRtl ? 'روابط واتساب الذكية' : 'WhatsApp Job Links', desc: isRtl ? 'استخراج الإعلانات وتوليد روابط تقديم' : 'Extract posts & generate links' },
    { to: '/admin/candidates?import=true', icon: FileSpreadsheet, title: isRtl ? 'استيراد Excel' : 'Excel Import', desc: isRtl ? 'رفع وتحليل قواعد بيانات المرشحين' : 'Bulk spreadsheet ingestion' },
    { to: '/admin/categories', icon: Layers, title: isRtl ? 'القطاعات الوظيفية' : 'Categories', desc: isRtl ? 'تنظيم وترتيب تصنيفات المهن' : 'Organize job sectors' },
    { to: '/admin/activity', icon: Activity, title: isRtl ? 'سجل النشاط والأمان' : 'Audit Log', desc: isRtl ? 'متابعة كافة العمليات بالمنصة' : 'Track system events' },
    { to: '/admin/settings', icon: Settings, title: isRtl ? 'إعدادات النظام' : 'System Settings', desc: isRtl ? 'ضبط الأسعار والحدود والتشغيل' : 'Configure platform rules' }
  ]

  const availabilityEntries = Object.entries(metrics?.candidatesByAvailability || {})
  const totalForAvail = availabilityEntries.reduce((sum, [, c]) => sum + c, 0) || 1

  const cairoDate = (() => {
    try {
      return new Intl.DateTimeFormat(isRtl ? 'ar-EG' : 'en-US', {
        timeZone: 'Africa/Cairo',
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }).format(new Date())
    } catch {
      return new Date().toISOString().slice(0, 10)
    }
  })()

  return (
    <div style={{ padding: 'clamp(1.25rem, 2.5vw, 2rem) clamp(1rem, 2.5vw, 1.75rem) 3.5rem', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Smart Hero Command Strip */}
      <div
        style={{
          background: '#000000',
          color: '#ffffff',
          borderRadius: '18px',
          padding: 'clamp(1.25rem, 3vw, 1.85rem)',
          marginBottom: '1.5rem',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1.25rem',
          boxShadow: '0 10px 28px rgba(0, 0, 0, 0.12)'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.73rem',
                fontWeight: 800,
                padding: '0.22rem 0.65rem',
                borderRadius: '999px',
                background: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.2)'
              }}
            >
              <span className="hero-pulse-dot" />
              <span>{isRtl ? 'النظام يعمل بكفاءة' : 'System Live'}</span>
            </span>
            <span style={{ fontSize: '0.78rem', color: '#a1a1aa', fontWeight: 600 }}>{cairoDate}</span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.4rem, 3vw, 1.95rem)', fontWeight: 900, margin: 0, lineHeight: 1.2 }}>
            {isRtl ? 'مركز قيادة عاشر جوبز' : 'Asher Jobs Command Center'}
          </h1>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem', color: '#d4d4d8' }}>
            {isRtl
              ? 'إدارة ذكية موحدة للمرشحين والشركات والوظائف والتنبيهات — استخدم Ctrl+K للانتقال السريع لأي مكان.'
              : 'Unified smart ecosystem for candidates, employers, jobs, and alerts — press Ctrl+K to jump anywhere.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          <Link
            to="/admin/search"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.65rem 1.15rem',
              borderRadius: '10px',
              background: '#ffffff',
              color: '#000000',
              fontWeight: 800,
              fontSize: '0.86rem',
              textDecoration: 'none'
            }}
          >
            <Search size={16} />
            <span>{isRtl ? 'البحث (Platinum)' : 'Search (Platinum)'}</span>
          </Link>

          <Link
            to="/admin/candidates?import=true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.65rem 1.1rem',
              borderRadius: '10px',
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.28)',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.86rem',
              textDecoration: 'none'
            }}
          >
            <FileSpreadsheet size={16} />
            <span>{isRtl ? 'استيراد Excel' : 'Import Excel'}</span>
          </Link>

          <button
            type="button"
            onClick={() => fetchMetrics(true)}
            disabled={refreshing}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.65rem 0.95rem',
              borderRadius: '10px',
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.22)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer'
            }}
            title={isRtl ? 'تحديث البيانات' : 'Refresh'}
          >
            <RefreshCw size={15} className={refreshing ? 'spin' : ''} />
            <span>{isRtl ? 'تحديث' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Error Notice */}
      {error && (
        <div
          style={{
            padding: '0.9rem 1.15rem',
            borderRadius: '12px',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            fontSize: '0.88rem',
            fontWeight: 700,
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem'
          }}
        >
          <span>{error}</span>
          <button type="button" onClick={() => fetchMetrics(true)} className="btn btn-outline btn-sm">
            {isRtl ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {/* Priority Action Center */}
      <section style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 900, margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Clock size={18} />
            <span>{isRtl ? 'مركز المهام العاجلة' : 'Action Center'}</span>
            {totalPendingActions > 0 ? (
              <span style={{ fontSize: '0.72rem', fontWeight: 900, padding: '0.15rem 0.55rem', borderRadius: '999px', background: '#ef4444', color: '#ffffff' }}>
                {totalPendingActions}
              </span>
            ) : (
              <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.15rem 0.55rem', borderRadius: '999px', background: '#dcfce7', color: '#15803d' }}>
                {isRtl ? 'مكتمل ✓' : 'All Clear ✓'}
              </span>
            )}
          </h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 245px), 1fr))', gap: '0.9rem' }}>
          {actionItems.map((item) => {
            const Icon = item.icon
            const hasItems = item.count > 0
            return (
              <Link
                key={item.id}
                to={item.to}
                className="admin-eco-card"
                style={{
                  padding: '1.05rem 1.15rem',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.85rem',
                  background: hasItems ? item.bg : '#ffffff',
                  borderColor: hasItems ? item.border : '#e4e4e7'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '10px',
                      background: '#ffffff',
                      border: `1px solid ${hasItems ? item.border : '#e4e4e7'}`,
                      color: hasItems ? item.tone : '#71717a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    <Icon size={19} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#09090b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#52525b', marginTop: 2 }}>
                      {item.desc}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: '1.45rem', fontWeight: 900, color: hasItems ? item.tone : '#a1a1aa', flexShrink: 0 }}>
                  {item.count}
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Core KPI Grid */}
      <section style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 195px), 1fr))', gap: '0.95rem' }}>
          {kpis.map((kpi) => {
            const Icon = kpi.icon
            return (
              <Link
                key={kpi.title}
                to={kpi.link}
                className="admin-eco-card"
                style={{
                  padding: '1.15rem 1.2rem',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.85rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#52525b' }}>{kpi.title}</span>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '8px',
                      background: '#f4f4f5',
                      color: '#000000',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Icon size={17} />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#000000', lineHeight: 1 }}>
                    {Number(kpi.value).toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#71717a', marginTop: '0.45rem' }}>
                    {kpi.meta}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Analytics Row: Top Professions + Availability Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '1.15rem', marginBottom: '1.75rem' }}>
        {/* Top Job Titles */}
        <div className="card" style={{ padding: '1.35rem', borderRadius: '14px', border: '1px solid #e4e4e7' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 900, margin: 0 }}>
              {isRtl ? 'أكثر المسميات الوظيفية تسجيلاً' : 'Top Registered Job Titles'}
            </h2>
            <Link to="/admin/jobs" style={{ fontSize: '0.78rem', fontWeight: 700, color: '#000000', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <span>{isRtl ? 'إدارة المهن' : 'View all'}</span>
              <ArrowIcon size={13} />
            </Link>
          </div>

          {(!metrics?.topJobs || metrics.topJobs.length === 0) ? (
            <p style={{ fontSize: '0.86rem', color: '#71717a', margin: 0 }}>
              {isRtl ? 'لا توجد بيانات كافية حالياً.' : 'No data available yet.'}
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {metrics.topJobs.map((item, i) => {
                const maxCount = metrics.topJobs[0]?.count || 1
                const pct = Math.round((item.count / maxCount) * 100)
                const label = isRtl ? (item.nameAr || item.name || item.job?.nameAr || item.job?.name) : (item.name || item.nameAr || item.job?.name || item.job?.nameAr)
                return (
                  <Link
                    key={item._id || i}
                    to={`/admin/candidates?jobId=${item._id}`}
                    style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '0.3rem' }}>
                      <span style={{ fontWeight: 700, color: '#18181b' }}>{label || (isRtl ? 'وظيفة' : 'Job')}</span>
                      <span style={{ fontWeight: 800, color: '#52525b' }}>{item.count} {isRtl ? 'مرشح' : ''}</span>
                    </div>
                    <div style={{ height: 8, background: '#f4f4f5', borderRadius: '999px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: i === 0 ? '#000000' : i < 3 ? '#3f3f46' : '#a1a1aa',
                          borderRadius: '999px',
                          transition: 'width 0.35s ease'
                        }}
                      />
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Availability Distribution */}
        <div className="card" style={{ padding: '1.35rem', borderRadius: '14px', border: '1px solid #e4e4e7' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 900, margin: '0 0 1.1rem' }}>
            {isRtl ? 'توزيع حالة توفر المرشحين' : 'Candidate Availability Distribution'}
          </h2>
          {availabilityEntries.length === 0 ? (
            <p style={{ fontSize: '0.86rem', color: '#71717a', margin: 0 }}>
              {isRtl ? 'لا توجد بيانات متاحة حالياً.' : 'No availability data yet.'}
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {availabilityEntries.map(([status, count]) => {
                const pct = Math.round((count / totalForAvail) * 100)
                const colors = {
                  Available: '#15803d',
                  Contacted: '#2563eb',
                  Interviewing: '#d97706',
                  Hired: '#4338ca',
                  'Not Available': '#71717a'
                }
                const labelsAr = {
                  Available: 'متاح للعمل',
                  Contacted: 'تم التواصل',
                  Interviewing: 'قيد المقابلة',
                  Hired: 'تم التوظيف',
                  'Not Available': 'غير متاح'
                }
                return (
                  <Link
                    key={status}
                    to={`/admin/candidates?availability=${encodeURIComponent(status)}`}
                    style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '0.28rem' }}>
                      <span style={{ fontWeight: 700 }}>{isRtl ? (labelsAr[status] || status) : status}</span>
                      <span style={{ fontWeight: 800, color: '#52525b' }}>{count} ({pct}%)</span>
                    </div>
                    <div style={{ height: 8, background: '#f4f4f5', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: colors[status] || '#52525b', borderRadius: '999px' }} />
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Ecosystem Quick-Launch Grid */}
      <section>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 900, margin: '0 0 0.85rem' }}>
          {isRtl ? 'منظومة الإدارة السريعة' : 'Ecosystem Quick Launch'}
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: '0.85rem' }}>
          {ecosystemModules.map((mod) => {
            const Icon = mod.icon
            return (
              <Link
                key={mod.to}
                to={mod.to}
                className="admin-eco-card"
                style={{
                  padding: '1rem 1.1rem',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '9px',
                      background: '#f4f4f5',
                      color: '#000000',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Icon size={18} />
                  </div>
                  {mod.tag && (
                    <span style={{ fontSize: '0.65rem', fontWeight: 800, padding: '0.14rem 0.48rem', borderRadius: '999px', background: '#000000', color: '#ffffff' }}>
                      {mod.tag}
                    </span>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#000000' }}>{mod.title}</div>
                  <div style={{ fontSize: '0.76rem', color: '#71717a', marginTop: 2 }}>{mod.desc}</div>
                </div>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
