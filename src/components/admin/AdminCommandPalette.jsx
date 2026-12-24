import React, { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  Layers,
  Link2,
  FileCheck,
  Bell,
  FileText,
  AlertCircle,
  Activity,
  Settings,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  FileSpreadsheet,
  ExternalLink,
  CornerDownLeft,
  X
} from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { adminApi } from '../../api/admin.api'

export default function AdminCommandPalette({ isOpen, onClose }) {
  const { isRtl } = useLanguage()
  const navigate = useNavigate()
  const inputRef = useRef(null)

  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [liveCandidates, setLiveCandidates] = useState([])
  const [liveCompanies, setLiveCompanies] = useState([])
  const [searching, setSearching] = useState(false)

  const staticItems = useMemo(() => [
    // Pages
    { id: 'p-dash', group: isRtl ? 'الصفحات الرئيسية' : 'Navigation', label: isRtl ? 'لوحة التحكم المركزية' : 'Dashboard', sub: '/admin/dashboard', path: '/admin/dashboard', icon: LayoutDashboard, keywords: 'dashboard home overview لوحة التحكم الرئيسية' },
    { id: 'p-search', group: isRtl ? 'البحث (Platinum)' : 'Search (Platinum)', label: isRtl ? 'البحث عن مرشحين' : 'Search Candidates', sub: '/admin/search', path: '/admin/search', icon: Search, keywords: 'search find candidates بحث مرشحين' },
    { id: 'p-cart', group: isRtl ? 'البحث (Platinum)' : 'Search (Platinum)', label: isRtl ? 'سلة المرشحين' : 'Candidate Cart', sub: '/admin/cart', path: '/admin/cart', icon: ShoppingCart, keywords: 'cart bulk export سلة تصدير' },
    { id: 'p-browse', group: isRtl ? 'البحث (Platinum)' : 'Search (Platinum)', label: isRtl ? 'تصفح VIP' : 'VIP Browse', sub: '/admin/browse', path: '/admin/browse', icon: Sparkles, keywords: 'vip platinum browse تصفح بلاتينيوم' },
    { id: 'p-cands', group: isRtl ? 'إدارة البيانات' : 'Data Management', label: isRtl ? 'إدارة المرشحين' : 'Manage Candidates', sub: '/admin/candidates', path: '/admin/candidates', icon: Users, keywords: 'candidates people مرشحين موظفين' },
    { id: 'p-comps', group: isRtl ? 'إدارة البيانات' : 'Data Management', label: isRtl ? 'الشركات والمصانع' : 'Companies & Factories', sub: '/admin/companies', path: '/admin/companies', icon: Building2, keywords: 'companies factories employers شركات مصانع' },
    { id: 'p-jobs', group: isRtl ? 'إدارة البيانات' : 'Data Management', label: isRtl ? 'الوظائف والمراجعة' : 'Jobs & Review Queue', sub: '/admin/jobs', path: '/admin/jobs', icon: Briefcase, keywords: 'jobs titles catalog وظائف مسميات كتالوج' },
    { id: 'p-cats', group: isRtl ? 'إدارة البيانات' : 'Data Management', label: isRtl ? 'القطاعات الوظيفية' : 'Job Categories', sub: '/admin/categories', path: '/admin/categories', icon: Layers, keywords: 'categories sectors قطاعات تصنيفات' },
    { id: 'p-sales', group: isRtl ? 'العمليات والتدقيق' : 'Operations & Audit', label: isRtl ? 'فرق المبيعات والعمولات' : 'Sales Teams & Analytics', sub: '/admin/sales', path: '/admin/sales', icon: TrendingUp, keywords: 'sales teams agents leader commission target gift free exception مبيعات فرق مناديب قائد عمولة تارجت مكافأة استثناء' },
    { id: 'p-links', group: isRtl ? 'العمليات والتدقيق' : 'Operations & Audit', label: isRtl ? 'روابط واتساب الذكية' : 'WhatsApp Job Links', sub: '/admin/job-links', path: '/admin/job-links', icon: Link2, keywords: 'whatsapp links post apply valid numbers روابط واتساب اعلانات تقديم ارقام معتمدة' },
    { id: 'p-recs', group: isRtl ? 'العمليات والتدقيق' : 'Operations & Audit', label: isRtl ? 'طلبات الترشيح' : 'Nominations', sub: '/admin/recommendations', path: '/admin/recommendations', icon: FileCheck, keywords: 'nominations referrals recommendations ترشيح توصيات' },
    { id: 'p-notif', group: isRtl ? 'العمليات والتدقيق' : 'Operations & Audit', label: isRtl ? 'الإشعارات والتدقيق' : 'Notifications & Conflicts', sub: '/admin/notifications', path: '/admin/notifications', icon: Bell, keywords: 'notifications alerts conflicts اشعارات تنبيهات تعارض' },
    { id: 'p-reqs', group: isRtl ? 'العمليات والتدقيق' : 'Operations & Audit', label: isRtl ? 'طلبات التوظيف' : 'Recruitment Requests', sub: '/admin/recruitment-requests', path: '/admin/recruitment-requests', icon: FileText, keywords: 'requests hiring طلبات توظيف' },
    { id: 'p-reps', group: isRtl ? 'العمليات والتدقيق' : 'Operations & Audit', label: isRtl ? 'البلاغات والشكاوى' : 'Issue Reports', sub: '/admin/reports', path: '/admin/reports', icon: AlertCircle, keywords: 'reports issues feedback بلاغات شكاوى' },
    { id: 'p-act', group: isRtl ? 'العمليات والتدقيق' : 'Operations & Audit', label: isRtl ? 'سجل النشاط الإداري' : 'Activity Audit Log', sub: '/admin/activity', path: '/admin/activity', icon: Activity, keywords: 'activity logs audit سجل نشاط امان' },
    { id: 'p-set', group: isRtl ? 'العمليات والتدقيق' : 'Operations & Audit', label: isRtl ? 'إعدادات النظام' : 'System Settings', sub: '/admin/settings', path: '/admin/settings', icon: Settings, keywords: 'settings config إعدادات نظام' },
    // Quick Actions
    { id: 'a-imp', group: isRtl ? 'إجراءات سريعة' : 'Quick Actions', label: isRtl ? 'استيراد مرشحين من ملف Excel' : 'Import Candidates (Excel)', sub: isRtl ? 'رفع وتحليل ملف قاعدة بيانات' : 'Upload & parse spreadsheet', path: '/admin/candidates?import=true', icon: FileSpreadsheet, keywords: 'import excel upload استيراد اكسيل رفع' },
    { id: 'a-pend', group: isRtl ? 'إجراءات سريعة' : 'Quick Actions', label: isRtl ? 'مراجعة الشركات المعلقة' : 'Review Pending Companies', sub: isRtl ? 'تصفية الشركات بانتظار الاعتماد' : 'Filter companies awaiting approval', path: '/admin/companies?status=Pending', icon: Building2, keywords: 'pending approve verify معلق اعتماد' },
    { id: 'a-pub', group: isRtl ? 'إجراءات سريعة' : 'Quick Actions', label: isRtl ? 'معاينة الموقع العام' : 'Open Public Website', sub: '/', path: '/', external: true, icon: ExternalLink, keywords: 'public site preview الموقع العام' }
  ], [isRtl])

  // Reset & focus on open
  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setSelectedIndex(0)
      setLiveCandidates([])
      setLiveCompanies([])
      setTimeout(() => inputRef.current?.focus(), 30)
    }
  }, [isOpen])

  // Debounced live DB lookup when query has 2+ chars
  useEffect(() => {
    if (!isOpen) return
    const q = query.trim()
    if (q.length < 2) {
      setLiveCandidates([])
      setLiveCompanies([])
      setSearching(false)
      return
    }
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const [candRes, compRes] = await Promise.allSettled([
          adminApi.listCandidates({ keyword: q, limit: 4 }),
          adminApi.listCompanies({ keyword: q, limit: 3 })
        ])
        setLiveCandidates(candRes.status === 'fulfilled' ? (candRes.value.data?.data || []) : [])
        setLiveCompanies(compRes.status === 'fulfilled' ? (compRes.value.data?.data || []) : [])
      } finally {
        setSearching(false)
      }
    }, 240)
    return () => clearTimeout(timer)
  }, [isOpen, query])

  const allItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filteredStatic = !q
      ? staticItems
      : staticItems.filter((item) =>
          item.label.toLowerCase().includes(q) ||
          item.sub.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
        )

    const candItems = liveCandidates.map((c) => ({
      id: `cand-${c._id}`,
      group: isRtl ? 'نتائج المرشحين' : 'Candidates',
      label: c.fullName,
      sub: `${c.phone || ''}${c.desiredJobId ? ` · ${isRtl ? (c.desiredJobId.nameAr || c.desiredJobId.name) : (c.desiredJobId.name || c.desiredJobId.nameAr)}` : ''}`,
      path: `/admin/candidates/${c._id}`,
      icon: Users
    }))

    const compItems = liveCompanies.map((comp) => ({
      id: `comp-${comp._id}`,
      group: isRtl ? 'نتائج الشركات' : 'Companies',
      label: comp.companyName,
      sub: `${comp.verificationStatus || ''} · ${comp.email || comp.phone || ''}`,
      path: `/admin/companies/${comp._id}`,
      icon: Building2
    }))

    return [...candItems, ...compItems, ...filteredStatic]
  }, [isRtl, liveCandidates, liveCompanies, query, staticItems])

  useEffect(() => {
    setSelectedIndex(0)
  }, [allItems.length, query])

  const handleSelect = (item) => {
    if (!item) return
    onClose()
    if (item.external) {
      window.open(item.path, '_blank', 'noopener,noreferrer')
    } else {
      navigate(item.path)
    }
  }

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => (allItems.length ? (prev + 1) % allItems.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) => (allItems.length ? (prev - 1 + allItems.length) % allItems.length : 0))
      } else if (e.key === 'Enter') {
        if (allItems[selectedIndex]) {
          e.preventDefault()
          handleSelect(allItems[selectedIndex])
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [allItems, isOpen, onClose, selectedIndex])

  if (!isOpen) return null

  // Group items while preserving flat index
  const grouped = []
  let flatIdx = 0
  for (const item of allItems) {
    let g = grouped.find((x) => x.name === item.group)
    if (!g) {
      g = { name: item.group, items: [] }
      grouped.push(g)
    }
    g.items.push({ ...item, flatIdx: flatIdx++ })
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        background: 'rgba(9, 9, 11, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: 'min(12vh, 96px) 1rem 1rem'
      }}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 620,
          background: '#ffffff',
          borderRadius: '16px',
          border: '1.5px solid #000000',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.3)',
          overflow: 'hidden',
          animation: 'modalIn 0.14s ease-out'
        }}
      >
        {/* Search Input Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            padding: '0.9rem 1.15rem',
            borderBottom: '1px solid #e4e4e7'
          }}
        >
          <Search size={19} style={{ color: '#000000', flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isRtl
                ? 'انتقل إلى صفحة، إجراء سريع، أو ابحث عن مرشح أو شركة...'
                : 'Jump to a page, quick action, or search candidates & companies...'
            }
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: '0.96rem',
              fontWeight: 600,
              color: '#000000',
              background: 'transparent'
            }}
          />
          {searching && (
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#71717a' }}>
              {isRtl ? 'بحث...' : 'Searching...'}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 28,
              height: 28,
              borderRadius: '7px',
              border: '1px solid #e4e4e7',
              background: '#fafafa',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
            aria-label="Close"
          >
            <X size={15} />
          </button>
        </div>

        {/* Results */}
        <div style={{ maxHeight: '56vh', overflowY: 'auto', padding: '0.5rem' }}>
          {grouped.length === 0 ? (
            <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#71717a', fontSize: '0.9rem' }}>
              {isRtl ? 'لا توجد نتائج مطابقة لبحثك' : 'No matching pages or records'}
            </div>
          ) : (
            grouped.map((group) => (
              <div key={group.name} style={{ marginBottom: '0.5rem' }}>
                <div
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    color: '#71717a',
                    padding: '0.35rem 0.7rem 0.25rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.03em'
                  }}
                >
                  {group.name}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon
                  const isSel = item.flatIdx === selectedIndex
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(item.flatIdx)}
                      onClick={() => handleSelect(item)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '9px',
                        border: 'none',
                        cursor: 'pointer',
                        background: isSel ? '#000000' : 'transparent',
                        color: isSel ? '#ffffff' : '#09090b',
                        textAlign: isRtl ? 'right' : 'left',
                        transition: 'background 0.1s'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                        <div
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: '7px',
                            background: isSel ? 'rgba(255,255,255,0.16)' : '#f4f4f5',
                            color: isSel ? '#ffffff' : '#18181b',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          <Icon size={15} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.label}
                          </div>
                          <div style={{ fontSize: '0.73rem', color: isSel ? '#d4d4d8' : '#71717a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.sub}
                          </div>
                        </div>
                      </div>
                      {isSel && <CornerDownLeft size={14} style={{ flexShrink: 0, opacity: 0.85 }} />}
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer Hints */}
        <div
          style={{
            padding: '0.6rem 1.15rem',
            background: '#fafafa',
            borderTop: '1px solid #e4e4e7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
            fontSize: '0.72rem',
            color: '#71717a',
            fontWeight: 600
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span><kbd className="admin-kbd">↑↓</kbd> {isRtl ? 'تنقل' : 'Navigate'}</span>
            <span><kbd className="admin-kbd">↵</kbd> {isRtl ? 'فتح' : 'Open'}</span>
            <span><kbd className="admin-kbd">Esc</kbd> {isRtl ? 'إغلاق' : 'Close'}</span>
          </div>
          <span>{isRtl ? 'لوحة أوامر مدير النظام الذكية' : 'Smart Admin Command Palette'}</span>
        </div>
      </div>
    </div>
  )
}
