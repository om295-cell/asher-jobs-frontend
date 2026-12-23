import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search,
  Sparkles,
  Award,
  Download,
  FileSpreadsheet,
  FolderArchive,
  ShoppingCart,
  Plus,
  Trash2,
  Phone,
  MessageCircle,
  Copy,
  Check,
  Eye,
  ExternalLink,
  X,
  ChevronDown,
  LayoutGrid,
  Table2,
  RotateCcw,
  MapPin,
  Briefcase,
  Calendar,
  GraduationCap,
  FileText,
  Mail,
  Users,
  ShieldAlert,
  Layers,
  CheckCircle2,
  SlidersHorizontal
} from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { adminApi } from '../../api/admin.api'
import { jobsApi } from '../../api/jobs.api'
import api from '../../api/client'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import Pagination from '../../components/ui/Pagination'
import EmptyState from '../../components/ui/EmptyState'
import StatusBadge from '../../components/ui/StatusBadge'

const CAREER_LEVELS = [
  'مبتدئ (1-3 سنوات)',
  'متوسط (3-5 سنوات)',
  'متقدم (5-7 سنوات)',
  'صاحب خبره كبيره (أكثر من 7 سنوات)'
]

const EXP_RANGES = [
  { value: '', labelAr: 'كل سنوات الخبرة', labelEn: 'All Experience' },
  { value: '0-2', labelAr: '0 - 2 سنة', labelEn: '0 - 2 years' },
  { value: '3-5', labelAr: '3 - 5 سنوات', labelEn: '3 - 5 years' },
  { value: '6-10', labelAr: '6 - 10 سنوات', labelEn: '6 - 10 years' },
  { value: '10+', labelAr: 'أكثر من 10 سنوات', labelEn: '10+ years' }
]

const AVAILABILITY_OPTIONS = [
  { value: 'Available', labelAr: 'متاح للعمل', labelEn: 'Available', bg: '#dcfce7', color: '#15803d', border: '#bbf7d0' },
  { value: 'Contacted', labelAr: 'تم التواصل', labelEn: 'Contacted', bg: '#dbeafe', color: '#1d4ed8', border: '#bfdbfe' },
  { value: 'Interviewing', labelAr: 'قيد المقابلة', labelEn: 'Interviewing', bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
  { value: 'Hired', labelAr: 'تم التوظيف', labelEn: 'Hired', bg: '#e0e7ff', color: '#4338ca', border: '#c7d2fe' },
  { value: 'Not Available', labelAr: 'غير متاح', labelEn: 'Not Available', bg: '#f4f4f5', color: '#52525b', border: '#e4e4e7' }
]

const UNIQUE_GOVERNORATES = [
  { value: 'Sharqia', labelAr: 'الشرقية (Sharqia)', labelEn: 'Sharqia' },
  { value: 'Cairo', labelAr: 'القاهرة (Cairo)', labelEn: 'Cairo' },
  { value: 'Giza', labelAr: 'الجيزة (Giza)', labelEn: 'Giza' },
  { value: 'Alexandria', labelAr: 'الإسكندرية (Alexandria)', labelEn: 'Alexandria' },
  { value: 'Qalyubia', labelAr: 'القليوبية (Qalyubia)', labelEn: 'Qalyubia' },
  { value: 'Dakahlia', labelAr: 'الدقهلية (Dakahlia)', labelEn: 'Dakahlia' },
  { value: 'Gharbia', labelAr: 'الغربية (Gharbia)', labelEn: 'Gharbia' },
  { value: 'Monufia', labelAr: 'المنوفية (Monufia)', labelEn: 'Monufia' },
  { value: 'Beheira', labelAr: 'البحيرة (Beheira)', labelEn: 'Beheira' },
  { value: 'Ismailia', labelAr: 'الإسماعيلية (Ismailia)', labelEn: 'Ismailia' },
  { value: 'Suez', labelAr: 'السويس (Suez)', labelEn: 'Suez' },
  { value: 'Port Said', labelAr: 'بورسعيد (Port Said)', labelEn: 'Port Said' }
]

function getCairoToday() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date())
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

function getAvailabilityMeta(status) {
  return AVAILABILITY_OPTIONS.find((o) => o.value === status) || AVAILABILITY_OPTIONS[4]
}

function getJobDisplayName(jobObj, isRtl) {
  if (!jobObj) return isRtl ? 'غير محدد' : 'N/A'
  if (typeof jobObj === 'string') return jobObj
  return isRtl ? (jobObj.nameAr || jobObj.name || 'غير محدد') : (jobObj.name || jobObj.nameAr || 'N/A')
}

function SearchableJobDropdown({ jobs, selectedJobId, onSelect, isRtl, placeholder, excludedIds = [] }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const wrapperRef = useRef(null)

  const selectedJob = useMemo(
    () => jobs.find((j) => String(j._id) === String(selectedJobId)),
    [jobs, selectedJobId]
  )

  const filtered = useMemo(() => {
    const excludedSet = new Set((excludedIds || []).map(String).filter(Boolean))
    const available = jobs.filter((j) => {
      const idStr = String(j._id)
      if (selectedJobId && idStr === String(selectedJobId)) return true
      return !excludedSet.has(idStr)
    })
    const q = query.trim().toLowerCase()
    if (!q) return available
    return available.filter((j) => {
      const en = (j.name || '').toLowerCase()
      const ar = (j.nameAr || '').toLowerCase()
      const cat = (j.categoryId?.nameAr || j.categoryId?.name || '').toLowerCase()
      return en.includes(q) || ar.includes(q) || cat.includes(q)
    })
  }, [jobs, query, excludedIds, selectedJobId])

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [])

  return (
    <div ref={wrapperRef} style={{ position: 'relative', width: '100%' }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          width: '100%',
          minHeight: '42px',
          padding: '0.5rem 0.75rem',
          borderRadius: '8px',
          border: selectedJob ? '1.5px solid #000000' : '1px solid #d4d4d8',
          background: '#ffffff',
          color: selectedJob ? '#000000' : '#71717a',
          fontSize: '0.86rem',
          fontWeight: selectedJob ? 700 : 500,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          cursor: 'pointer',
          textAlign: isRtl ? 'right' : 'left'
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selectedJob
            ? getJobDisplayName(selectedJob, isRtl)
            : (placeholder || (isRtl ? 'جميع التخصصات والمسميات' : 'All Job Titles'))}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
          {selectedJob && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation()
                onSelect('')
                setQuery('')
              }}
              style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                background: '#f4f4f5',
                color: '#18181b',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title={isRtl ? 'إلغاء' : 'Clear'}
            >
              <X size={12} />
            </span>
          )}
          <ChevronDown size={15} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
        </span>
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 250,
            background: '#ffffff',
            border: '1.5px solid #000000',
            borderRadius: '10px',
            boxShadow: '0 14px 32px rgba(0,0,0,0.14)',
            padding: '0.5rem',
            maxHeight: '290px',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div style={{ position: 'relative', marginBottom: '0.45rem' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                top: '50%',
                [isRtl ? 'right' : 'left']: '10px',
                transform: 'translateY(-50%)',
                color: '#71717a'
              }}
            />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isRtl ? 'ابحث باسم الوظيفة أو القطاع...' : 'Search job title or category...'}
              style={{
                width: '100%',
                padding: isRtl ? '0.45rem 2rem 0.45rem 0.65rem' : '0.45rem 0.65rem 0.45rem 2rem',
                borderRadius: '7px',
                border: '1px solid #d4d4d8',
                fontSize: '0.84rem',
                outline: 'none'
              }}
            />
          </div>

          <div style={{ overflowY: 'auto', flex: 1 }}>
            <div
              onClick={() => { onSelect(''); setOpen(false); setQuery('') }}
              style={{
                padding: '0.48rem 0.65rem',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.84rem',
                fontWeight: !selectedJobId ? 800 : 500,
                background: !selectedJobId ? '#f4f4f5' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <span>{placeholder || (isRtl ? 'جميع التخصصات والمسميات' : 'All Job Titles')}</span>
              {!selectedJobId && <Check size={14} />}
            </div>

            {filtered.length === 0 ? (
              <div style={{ padding: '0.85rem', textAlign: 'center', fontSize: '0.82rem', color: '#71717a' }}>
                {isRtl ? 'لا توجد مسميات مطابقة' : 'No matching job titles'}
              </div>
            ) : (
              filtered.map((j) => {
                const isSel = String(j._id) === String(selectedJobId)
                const catName = j.categoryId ? getJobDisplayName(j.categoryId, isRtl) : ''
                return (
                  <div
                    key={j._id}
                    onClick={() => { onSelect(j._id); setOpen(false); setQuery('') }}
                    style={{
                      padding: '0.48rem 0.65rem',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      background: isSel ? '#f4f4f5' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem'
                    }}
                    onMouseEnter={(e) => { if (!isSel) e.currentTarget.style.background = '#fafafa' }}
                    onMouseLeave={(e) => { if (!isSel) e.currentTarget.style.background = 'transparent' }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: isSel ? 800 : 600, color: '#09090b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {getJobDisplayName(j, isRtl)}
                      </div>
                      {catName && <div style={{ fontSize: '0.7rem', color: '#71717a' }}>{catName}</div>}
                    </div>
                    {isSel && <Check size={14} style={{ flexShrink: 0 }} />}
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* Platinum Dark-Header Single Candidate Detail Modal */
function PlatinumCandidateModal({
  candidate,
  isRtl,
  onClose,
  onCopyPhone,
  copiedId,
  onDownloadSingle,
  downloadingId,
  onDownloadCv,
  onStatusChange,
  onToggleCartPin,
  isPinned
}) {
  if (!candidate) return null

  const jobList = []
  if (candidate.desiredJobId) {
    jobList.push({ priority: 1, title: getJobDisplayName(candidate.desiredJobId, isRtl), level: candidate.careerLevel || '' })
  }
  if (candidate.secondJobId) {
    jobList.push({ priority: 2, title: getJobDisplayName(candidate.secondJobId, isRtl), level: candidate.secondCareerLevel || '' })
  }
  if (candidate.thirdJobId) {
    jobList.push({ priority: 3, title: getJobDisplayName(candidate.thirdJobId, isRtl), level: candidate.thirdCareerLevel || '' })
  }

  const availMeta = getAvailabilityMeta(candidate.availabilityStatus)
  const cleanPhone = (candidate.phone || '').replace(/[\s\-+]/g, '')
  const waNum = cleanPhone.startsWith('0') ? `20${cleanPhone.slice(1)}` : cleanPhone

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1rem'
      }}
      onClick={onClose}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 660,
          background: '#ffffff',
          borderRadius: '16px',
          border: '1.5px solid #000000',
          boxShadow: '0 22px 48px rgba(0, 0, 0, 0.28)',
          overflow: 'hidden',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Platinum Black Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            background: '#000000',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                background: '#ffffff',
                color: '#000000',
                fontWeight: 900,
                fontSize: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              {(candidate.fullName || 'م').trim().charAt(0)}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
                  {candidate.fullName}
                </h2>
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    padding: '0.15rem 0.5rem',
                    borderRadius: '999px',
                    background: availMeta.bg,
                    color: availMeta.color
                  }}
                >
                  {isRtl ? availMeta.labelAr : availMeta.labelEn}
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#a1a1aa', marginTop: '0.18rem' }}>
                {jobList[0]?.title || (isRtl ? 'مرشح' : 'Candidate')}
                {candidate.categoryId ? ` • ${getJobDisplayName(candidate.categoryId, isRtl)}` : ''}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#ffffff',
              borderRadius: '8px',
              width: 34,
              height: 34,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '1.35rem 1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {/* Contact & Meta Grid (Platinum Style) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
              gap: '0.85rem',
              padding: '1rem',
              background: '#f4f4f5',
              borderRadius: '12px',
              border: '1px solid #e4e4e7',
              fontSize: '0.875rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Phone size={15} />
                <span style={{ fontWeight: 800, fontFamily: 'monospace' }} dir="ltr">{candidate.phone || '—'}</span>
              </div>
              <div style={{ display: 'inline-flex', gap: '0.3rem' }}>
                <button
                  type="button"
                  onClick={() => onCopyPhone(candidate._id, candidate.phone)}
                  style={{ width: 28, height: 28, borderRadius: '6px', border: '1px solid #d4d4d8', background: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                  title={isRtl ? 'نسخ' : 'Copy'}
                >
                  {copiedId === candidate._id ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                </button>
                <a
                  href={`tel:${candidate.phone}`}
                  style={{ width: 28, height: 28, borderRadius: '6px', background: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <Phone size={13} />
                </a>
                <a
                  href={`https://wa.me/${waNum}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ width: 28, height: 28, borderRadius: '6px', background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <MessageCircle size={13} />
                </a>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Mail size={15} />
              <span style={{ wordBreak: 'break-all', fontWeight: 600 }}>{candidate.email || '—'}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin size={15} />
              <span style={{ fontWeight: 600 }}>{candidate.governorate || '—'} • {candidate.area || '—'}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={15} />
              <span>
                {isRtl ? 'سنوات الخبرة: ' : 'Experience: '}
                <strong>{candidate.yearsOfExperience ?? 0} {isRtl ? 'سنوات' : 'years'}</strong>
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <GraduationCap size={15} />
              <span style={{ fontWeight: 600 }}>{candidate.qualification || '—'}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Award size={15} />
              <span style={{ fontWeight: 600 }}>{candidate.careerLevel || (isRtl ? 'غير محدد' : 'N/A')}</span>
            </div>
          </div>

          {/* Desired Job Titles & Career Levels */}
          {jobList.length > 0 && (
            <div>
              <h4 style={{ fontSize: '0.82rem', fontWeight: 800, color: '#18181b', marginBottom: '0.5rem' }}>
                {isRtl ? 'المسميات الوظيفية والمستويات المهنية' : 'Desired Job Titles & Levels'}
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {jobList.map((dj) => (
                  <div
                    key={dj.priority}
                    style={{
                      padding: '0.65rem 0.85rem',
                      background: '#ffffff',
                      border: '1px solid #e4e4e7',
                      borderRadius: '8px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      fontSize: '0.84rem'
                    }}
                  >
                    <span style={{ fontWeight: 800, color: '#09090b' }}>
                      #{dj.priority} {dj.title}
                    </span>
                    <span style={{ padding: '0.18rem 0.55rem', background: '#f4f4f5', borderRadius: '5px', fontSize: '0.75rem', fontWeight: 700, color: '#27272a' }}>
                      {dj.level || '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Skills */}
          {Array.isArray(candidate.skills) && candidate.skills.length > 0 && (
            <div>
              <h4 style={{ fontSize: '0.82rem', fontWeight: 800, color: '#18181b', marginBottom: '0.45rem' }}>
                {isRtl ? 'المهارات' : 'Skills'}
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {candidate.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      padding: '0.2rem 0.55rem',
                      borderRadius: '6px',
                      background: '#f4f4f5',
                      border: '1px solid #e4e4e7',
                      color: '#18181b'
                    }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Quick Availability & Account Control */}
          <div
            style={{
              padding: '0.85rem 1rem',
              background: '#fafafa',
              borderRadius: '10px',
              border: '1px solid #e4e4e7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 800 }}>
                {isRtl ? 'حالة التوفر:' : 'Availability:'}
              </span>
              {candidate.accountStatus && candidate.accountStatus !== 'active' && (
                <StatusBadge status={candidate.accountStatus} />
              )}
            </div>
            <select
              value={candidate.availabilityStatus || 'Available'}
              onChange={(e) => onStatusChange(candidate._id, e.target.value)}
              className="form-control"
              style={{ width: 'auto', minWidth: 165, minHeight: 36, fontSize: '0.84rem', fontWeight: 700 }}
            >
              {AVAILABILITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {isRtl ? opt.labelAr : opt.labelEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '1rem 1.5rem',
            background: '#fafafa',
            borderTop: '1px solid #e4e4e7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.6rem'
          }}
        >
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => onToggleCartPin(candidate)}
              className="btn btn-outline btn-sm"
              style={{ fontWeight: 700, borderColor: isPinned ? '#000000' : '#d4d4d8', background: isPinned ? '#f4f4f5' : '#ffffff' }}
            >
              <ShoppingCart size={14} />
              <span>{isPinned ? (isRtl ? 'محدد في التصدير' : 'Selected') : (isRtl ? 'تحديد للتصدير' : 'Select')}</span>
            </button>
            {candidate.cvUrl && (
              <button type="button" onClick={() => onDownloadCv(candidate)} className="btn btn-outline btn-sm" style={{ fontWeight: 700 }}>
                <FileText size={14} />
                <span>{isRtl ? 'تحميل CV' : 'CV'}</span>
              </button>
            )}
            <Link to={`/admin/candidates/${candidate._id}`} className="btn btn-outline btn-sm" style={{ fontWeight: 700 }}>
              <ExternalLink size={14} />
              <span>{isRtl ? 'تعديل كامل' : 'Full Edit'}</span>
            </Link>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" onClick={onClose} className="btn btn-outline btn-sm" style={{ fontWeight: 700 }}>
              {isRtl ? 'إغلاق' : 'Close'}
            </button>
            <button
              type="button"
              onClick={() => onDownloadSingle(candidate._id, candidate.fullName)}
              disabled={downloadingId === candidate._id}
              className="btn btn-primary btn-sm"
              style={{ fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <FileSpreadsheet size={15} />
              <span>{downloadingId === candidate._id ? '...' : (isRtl ? 'تحميل Excel فردي' : 'Download Excel')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AdminSearch() {
  const { isRtl } = useLanguage()
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  // Mode: 'browse' (Platinum 1-by-1 VIP cards/table) | 'bulk' (Platinum Multi-Title Cart Export)
  const [activeMode, setActiveMode] = useState(searchParams.get('mode') === 'bulk' ? 'bulk' : 'browse')

  const [jobs, setJobs] = useState([])
  const [categories, setCategories] = useState([])
  const [candidates, setCandidates] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1)
  const [limit, setLimit] = useState(Number(searchParams.get('limit')) || 12)
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState('cards') // Default to Platinum Cards!
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [exportingFormat, setExportingFormat] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)
  const [detailCandidate, setDetailCandidate] = useState(null)
  const [copiedId, setCopiedId] = useState(null)
  const [pinnedIds, setPinnedIds] = useState([])

  // Filters
  const [filters, setFilters] = useState({
    keyword: searchParams.get('keyword') || '',
    jobId: searchParams.get('jobId') || '',
    governorate: searchParams.get('governorate') || '',
    expRange: searchParams.get('expRange') || '',
    careerLevel: searchParams.get('careerLevel') || '',
    categoryId: searchParams.get('categoryId') || '',
    availability: searchParams.get('availability') || '',
    accountStatus: searchParams.get('accountStatus') || ''
  })

  // Bulk Multi-Title Cart State (Platinum Cart Experience)
  const [bulkRows, setBulkRows] = useState([{ id: 'row-1', jobId: '', careerLevel: '', quantity: 10 }])
  const [bulkAvailability, setBulkAvailability] = useState('')
  const [bulkFormat, setBulkFormat] = useState('multi_sheet') // multi_sheet | single_sheet | zip
  const [bulkPreview, setBulkPreview] = useState(null)
  const [bulkLoadingPreview, setBulkLoadingPreview] = useState(false)
  const [bulkExporting, setBulkExporting] = useState(false)

  useEffect(() => {
    Promise.all([jobsApi.getJobs(), jobsApi.getCategories()])
      .then(([jobRes, catRes]) => {
        setJobs(jobRes.data?.data || [])
        setCategories((catRes.data?.data || []).filter((c) => c.name !== 'Uncategorized'))
      })
      .catch(() => {})
  }, [])

  const buildQueryParams = useCallback((f, targetPage, targetLimit) => {
    const params = {}
    if (targetPage) params.page = targetPage
    if (targetLimit) params.limit = targetLimit
    if (f.keyword.trim()) params.keyword = f.keyword.trim()
    if (f.jobId) params.jobId = f.jobId
    if (f.categoryId) params.categoryId = f.categoryId
    if (f.careerLevel) params.careerLevel = f.careerLevel
    if (f.availability) params.availability = f.availability
    if (f.accountStatus) params.accountStatus = f.accountStatus
    if (f.governorate) params.governorate = f.governorate
    if (f.expRange) {
      const parts = f.expRange.split('-')
      if (parts.length === 2) {
        params.minExperience = parts[0]
        params.maxExperience = parts[1]
      } else if (f.expRange === '10+') {
        params.minExperience = 10
      }
    }
    return params
  }, [])

  const syncUrlParams = useCallback((f, targetPage, targetLimit, mode) => {
    const next = new URLSearchParams()
    if (mode === 'bulk') next.set('mode', 'bulk')
    if (f.keyword.trim()) next.set('keyword', f.keyword.trim())
    if (f.jobId) next.set('jobId', f.jobId)
    if (f.categoryId) next.set('categoryId', f.categoryId)
    if (f.careerLevel) next.set('careerLevel', f.careerLevel)
    if (f.expRange) next.set('expRange', f.expRange)
    if (f.availability) next.set('availability', f.availability)
    if (f.accountStatus) next.set('accountStatus', f.accountStatus)
    if (f.governorate) next.set('governorate', f.governorate)
    if (targetPage > 1) next.set('page', String(targetPage))
    if (targetLimit !== 12) next.set('limit', String(targetLimit))
    setSearchParams(next, { replace: true })
  }, [setSearchParams])

  const executeSearch = useCallback(async (activeFilters, targetPage = 1, targetLimit = limit) => {
    setLoading(true)
    try {
      const params = buildQueryParams(activeFilters, targetPage, targetLimit)
      const res = await adminApi.listCandidates(params)
      setCandidates(res.data?.data || [])
      setTotal(res.data?.pagination?.total || 0)
      setTotalPages(res.data?.pagination?.totalPages || 1)
      setPage(targetPage)
      syncUrlParams(activeFilters, targetPage, targetLimit, activeMode)
    } catch (err) {
      showToast(err.response?.data?.message || (isRtl ? 'فشل تحميل بيانات التصفح' : 'Failed to load candidates'), 'error')
    } finally {
      setLoading(false)
    }
  }, [activeMode, buildQueryParams, isRtl, limit, showToast, syncUrlParams])

  useEffect(() => {
    executeSearch(filters, page, limit)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleFilterSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    executeSearch(filters, 1, limit)
  }

  const updateFilter = (key, value, runNow = true) => {
    const next = { ...filters, [key]: value }
    setFilters(next)
    if (runNow) executeSearch(next, 1, limit)
  }

  const handleReset = () => {
    const empty = {
      keyword: '',
      jobId: '',
      governorate: '',
      expRange: '',
      careerLevel: '',
      categoryId: '',
      availability: '',
      accountStatus: ''
    }
    setFilters(empty)
    executeSearch(empty, 1, limit)
  }

  // Strictly 1 Candidate Excel Download (Platinum 1-Click)
  const handleDownloadSingleCandidate = async (candidateId, candidateName) => {
    setDownloadingId(candidateId)
    try {
      const res = await adminApi.exportCandidates({ candidateId, format: 'xlsx' })
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `candidate_${(candidateName || candidateId).replace(/[/\\?%*:|"<>]/g, '_')}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
      showToast(isRtl ? 'تم تحميل ملف Excel الفردي (4 أعمدة فقط) بنجاح!' : 'Single candidate Excel downloaded (4 columns)!', 'success')
    } catch {
      showToast(isRtl ? 'فشل تحميل ملف المرشح' : 'Failed to download candidate Excel', 'error')
    } finally {
      setDownloadingId(null)
    }
  }

  // Export all filtered (or pinned selected) candidates
  const handleExportResults = async (format = 'xlsx', onlyPinned = false) => {
    try {
      setExportingFormat(onlyPinned ? 'pinned' : format)
      const params = onlyPinned
        ? { candidateIds: pinnedIds.join(','), format, limit: pinnedIds.length }
        : { ...buildQueryParams(filters, undefined, 5000), format }
      const res = await adminApi.exportCandidates(params)
      const mime = format === 'csv'
        ? 'text/csv;charset=utf-8;'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      const blob = new Blob([res.data], { type: mime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `asher_admin_${onlyPinned ? 'selected' : 'candidates'}_${new Date().toISOString().slice(0, 10)}.${format}`
      a.click()
      URL.revokeObjectURL(url)
      showToast(
        isRtl
          ? `تم التصدير بنجاح (${format.toUpperCase()}) بالأعمدة الأربعة فقط`
          : `Exported successfully (${format.toUpperCase()}) — 4 columns only`,
        'success'
      )
    } catch {
      showToast(isRtl ? 'فشل تصدير الملف' : 'Export failed', 'error')
    } finally {
      setExportingFormat(null)
    }
  }

  const handleCopyPhone = async (id, phone) => {
    try {
      await navigator.clipboard.writeText(phone || '')
      setCopiedId(id)
      showToast(isRtl ? 'تم نسخ رقم الهاتف' : 'Phone copied', 'success')
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800)
    } catch {
      showToast(isRtl ? 'تعذر النسخ' : 'Copy failed', 'error')
    }
  }

  const handleStatusChange = async (candidateId, newStatus) => {
    try {
      await adminApi.updateCandidateStatus(candidateId, newStatus)
      setCandidates((prev) => prev.map((c) => (c._id === candidateId ? { ...c, availabilityStatus: newStatus } : c)))
      setDetailCandidate((prev) => (prev && prev._id === candidateId ? { ...prev, availabilityStatus: newStatus } : prev))
      showToast(isRtl ? 'تم تحديث حالة التوفر' : 'Availability updated', 'success')
    } catch (err) {
      showToast(err.response?.data?.message || (isRtl ? 'فشل التحديث' : 'Update failed'), 'error')
    }
  }

  const handleDownloadCv = async (candidate) => {
    try {
      const res = await api.get(`/candidates/cv/${candidate._id}`, { responseType: 'blob' })
      const blob = new Blob([res.data])
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = candidate.cvOriginalName || `${candidate.fullName || 'candidate'}_cv.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      showToast(isRtl ? 'ملف السيرة الذاتية غير متوفر حالياً' : 'CV file not available', 'error')
    }
  }

  const togglePinCandidate = (candidate) => {
    const id = candidate._id
    setPinnedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  // Bulk Cart Handlers
  const addBulkRow = () => {
    if (bulkRows.length >= 20) {
      showToast(isRtl ? 'الحد الأقصى 20 مسمى وظيفي في العملية الواحدة' : 'Maximum 20 titles per export', 'warning')
      return
    }
    setBulkRows((prev) => [...prev, { id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, jobId: '', careerLevel: '', quantity: 10 }])
  }

  const updateBulkRow = (rowId, field, value) => {
    setBulkRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, [field]: value } : r)))
  }

  const removeBulkRow = (rowId) => {
    setBulkRows((prev) => (prev.length === 1 ? [{ id: 'row-1', jobId: '', careerLevel: '', quantity: 10 }] : prev.filter((r) => r.id !== rowId)))
  }

  const handleBulkPreview = async () => {
    const valid = bulkRows.filter((r) => r.jobId)
    if (valid.length === 0) {
      showToast(isRtl ? 'اختر مسمى وظيفياً واحداً على الأقل' : 'Select at least one job title', 'warning')
      return
    }
    setBulkLoadingPreview(true)
    try {
      const res = await adminApi.previewBulkCandidates({
        items: valid.map((r) => ({ jobId: r.jobId, careerLevel: r.careerLevel, quantity: Number(r.quantity) || 0 })),
        availability: bulkAvailability
      })
      setBulkPreview(res.data?.data?.items || [])
    } catch {
      showToast(isRtl ? 'فشل معاينة النتائج' : 'Preview failed', 'error')
    } finally {
      setBulkLoadingPreview(false)
    }
  }

  const handleBulkExport = async () => {
    const valid = bulkRows.filter((r) => r.jobId)
    if (valid.length === 0) {
      showToast(isRtl ? 'اختر مسمى وظيفياً واحداً على الأقل للتصدير' : 'Select at least one job title to export', 'warning')
      return
    }
    setBulkExporting(true)
    try {
      const res = await adminApi.bulkExportCandidates({
        items: valid.map((r) => ({ jobId: r.jobId, careerLevel: r.careerLevel, quantity: Number(r.quantity) || 0 })),
        availability: bulkAvailability,
        format: bulkFormat
      })
      const isZip = bulkFormat === 'zip'
      const mime = isZip
        ? 'application/zip'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      const blob = new Blob([res.data], { type: mime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const dateStr = new Date().toISOString().slice(0, 10)
      a.download = isZip
        ? `asher_admin_bulk_archive_${dateStr}.zip`
        : `asher_admin_bulk_${bulkFormat}_${dateStr}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
      showToast(
        isZip
          ? (isRtl ? 'تم تحميل أرشيف ZIP بنجاح (4 أعمدة فقط في كل ملف)!' : 'ZIP archive downloaded (4 columns per file)!')
          : (isRtl ? 'تم تحميل ملف Excel المجمع بنجاح (4 أعمدة فقط)!' : 'Bulk Excel downloaded (4 columns only)!'),
        'success'
      )
    } catch {
      showToast(isRtl ? 'فشل التصدير المجمع' : 'Bulk export failed', 'error')
    } finally {
      setBulkExporting(false)
    }
  }

  const activeChips = useMemo(() => {
    const list = []
    if (filters.keyword.trim()) list.push({ key: 'keyword', label: `${isRtl ? 'بحث' : 'Query'}: ${filters.keyword.trim()}` })
    if (filters.jobId) {
      const j = jobs.find((x) => String(x._id) === String(filters.jobId))
      list.push({ key: 'jobId', label: `${isRtl ? 'التخصص' : 'Job'}: ${j ? getJobDisplayName(j, isRtl) : filters.jobId}` })
    }
    if (filters.governorate) list.push({ key: 'governorate', label: `${isRtl ? 'المحافظة' : 'Gov'}: ${filters.governorate}` })
    if (filters.expRange) {
      const er = EXP_RANGES.find((r) => r.value === filters.expRange)
      list.push({ key: 'expRange', label: `${isRtl ? 'الخبرة' : 'Exp'}: ${er ? (isRtl ? er.labelAr : er.labelEn) : filters.expRange}` })
    }
    if (filters.careerLevel) list.push({ key: 'careerLevel', label: `${isRtl ? 'المستوى' : 'Level'}: ${filters.careerLevel}` })
    if (filters.categoryId) {
      const c = categories.find((x) => String(x._id) === String(filters.categoryId))
      list.push({ key: 'categoryId', label: `${isRtl ? 'القطاع' : 'Category'}: ${c ? getJobDisplayName(c, isRtl) : filters.categoryId}` })
    }
    if (filters.availability) {
      const av = getAvailabilityMeta(filters.availability)
      list.push({ key: 'availability', label: `${isRtl ? 'التوفر' : 'Status'}: ${isRtl ? av.labelAr : av.labelEn}` })
    }
    if (filters.accountStatus) list.push({ key: 'accountStatus', label: `${isRtl ? 'الحساب' : 'Account'}: ${filters.accountStatus}` })
    return list
  }, [categories, filters, isRtl, jobs])

  const selectedBulkJobIds = bulkRows.map((r) => r.jobId).filter(Boolean)

  return (
    <div
      style={{ padding: 'clamp(1.25rem, 3vw, 2.25rem) 0 4rem', background: 'var(--bg-page)', minHeight: '88vh' }}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div className="container" style={{ maxWidth: '1320px' }}>
        {/* Page Top Header (Exact Platinum Style) */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            marginBottom: '1.35rem'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '10px',
                  background: '#000000',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Sparkles size={20} />
              </div>
              <h1 style={{ fontSize: 'clamp(1.35rem, 3vw, 1.75rem)', fontWeight: 900, margin: 0, color: '#000000' }}>
                {isRtl ? 'بوابة البحث الشامل (تجربة Platinum VIP)' : 'Platinum Search & Browse Portal'}
              </h1>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '0.2rem 0.65rem',
                  borderRadius: '999px',
                  background: '#000000',
                  color: '#ffffff'
                }}
              >
                {isRtl ? 'Super Admin • VIP' : 'Super Admin • VIP'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#52525b' }}>
              {isRtl
                ? 'تصفح كامل لقاعدة البيانات • استعراض وتحميل فردي بضغطة زر • سلة التصدير المجمع (Excel / ZIP) بـ 4 أعمدة فقط'
                : 'Unlimited pool browsing • 1-click single profile Excel download • Multi-title bulk Excel / ZIP export (4 columns only)'}
            </p>
          </div>

          {/* Mode Toggle Pills (Direct Browse vs Multi-Title Bulk Cart) */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => { setActiveMode('browse'); syncUrlParams(filters, page, limit, 'browse') }}
              className={activeMode === 'browse' ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, padding: '0.55rem 1rem', borderRadius: '8px' }}
            >
              <Sparkles size={15} />
              <span>{isRtl ? 'تصفح مباشر (Platinum)' : 'Direct Browse (Platinum)'}</span>
            </button>
            <button
              type="button"
              onClick={() => { setActiveMode('bulk'); syncUrlParams(filters, page, limit, 'bulk') }}
              className={activeMode === 'bulk' ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm'}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, padding: '0.55rem 1rem', borderRadius: '8px' }}
            >
              <ShoppingCart size={15} />
              <span>{isRtl ? 'بحث وتصدير مجمع (Cart)' : 'Multi-Title Cart'}</span>
            </button>
            <Link
              to="/admin/candidates"
              className="btn btn-outline btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, padding: '0.55rem 0.9rem', borderRadius: '8px' }}
            >
              <Users size={15} />
              <span>{isRtl ? 'إدارة المرشحين' : 'Manage'}</span>
            </Link>
          </div>
        </div>

        {/* Platinum Black Status / Entitlements Bar */}
        <div
          style={{
            background: '#000000',
            color: '#ffffff',
            borderRadius: '14px',
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            boxShadow: 'var(--shadow-md)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.14)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Award size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#a1a1aa', fontWeight: 600 }}>
                {isRtl ? 'مستوى الصلاحية المفعّل' : 'Active Access Tier'}
              </div>
              <div style={{ fontSize: '0.96rem', fontWeight: 800 }}>
                {isRtl
                  ? 'صلاحية مدير النظام الكاملة • تصفح وتحميل بلا حدود يومية أو شهرية'
                  : 'Full Super Admin Tier • Unlimited Browsing & Downloads'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', fontSize: '0.8rem' }}>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '0.35rem 0.75rem', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.15)', fontWeight: 700 }}>
              <span style={{ color: '#d4d4d8' }}>{isRtl ? 'النتائج المطابقة: ' : 'Matches: '}</span>
              <span>{loading ? '…' : total.toLocaleString()}</span>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '0.35rem 0.75rem', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.15)', fontWeight: 700 }}>
              <span style={{ color: '#d4d4d8' }}>{isRtl ? 'توقيت القاهرة: ' : 'Cairo Time: '}</span>
              <span>{getCairoToday()}</span>
            </div>
            <div style={{ color: '#d4d4d8', fontSize: '0.76rem' }}>
              {isRtl ? '⚡ تصدير نظيف: الاسم، الهاتف، المسمى الوظيفي، مستوى الخبرة' : '⚡ Clean export: Name, Phone, Job Title, Career Level'}
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            MODE 1: PLATINUM DIRECT BROWSE & SEARCH
           ══════════════════════════════════════════════════════════════════ */}
        {activeMode === 'browse' ? (
          <>
            {/* Filter Toolbar Card */}
            <div
              className="card"
              style={{
                padding: '1.25rem',
                borderRadius: '14px',
                marginBottom: '1.25rem',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <form onSubmit={handleFilterSubmit}>
                {/* Primary Row (matches Platinum Browse: Keyword + Job Title + Governorate + Experience + Actions) */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                    gap: '0.9rem',
                    alignItems: 'flex-end'
                  }}
                >
                  <div>
                    <label className="form-label" style={{ fontSize: '0.78rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                      {isRtl ? 'التخصص / المسمى الوظيفي' : 'Job Title / Specialization'}
                    </label>
                    <SearchableJobDropdown
                      jobs={jobs}
                      selectedJobId={filters.jobId}
                      onSelect={(v) => updateFilter('jobId', v, true)}
                      isRtl={isRtl}
                    />
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: '0.78rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                      {isRtl ? 'المحافظة' : 'Governorate'}
                    </label>
                    <select
                      className="form-control"
                      value={filters.governorate}
                      onChange={(e) => updateFilter('governorate', e.target.value, true)}
                      style={{ minHeight: '42px', fontSize: '0.86rem', fontWeight: 600 }}
                    >
                      <option value="">{isRtl ? 'جميع المحافظات' : 'All Governorates'}</option>
                      {UNIQUE_GOVERNORATES.map((g) => (
                        <option key={g.value} value={g.value}>{isRtl ? g.labelAr : g.labelEn}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: '0.78rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                      {isRtl ? 'سنوات الخبرة' : 'Years of Experience'}
                    </label>
                    <select
                      className="form-control"
                      value={filters.expRange}
                      onChange={(e) => updateFilter('expRange', e.target.value, true)}
                      style={{ minHeight: '42px', fontSize: '0.86rem', fontWeight: 600 }}
                    >
                      {EXP_RANGES.map((r) => (
                        <option key={r.value} value={r.value}>{isRtl ? r.labelAr : r.labelEn}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: '0.78rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                      {isRtl ? 'بحث بالاسم / الهاتف / المنطقة' : 'Keyword (Name / Phone / Area)'}
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Search size={15} style={{ position: 'absolute', top: '50%', [isRtl ? 'right' : 'left']: 10, transform: 'translateY(-50%)', color: '#71717a' }} />
                      <input
                        type="text"
                        className="form-control"
                        value={filters.keyword}
                        onChange={(e) => updateFilter('keyword', e.target.value, false)}
                        placeholder={isRtl ? 'مثال: أحمد، 010...' : 'e.g. Ahmed, 010...'}
                        style={{ minHeight: '42px', fontSize: '0.86rem', padding: isRtl ? '0.5rem 2rem 0.5rem 0.75rem' : '0.5rem 0.75rem 0.5rem 2rem' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ flex: 1, minHeight: '42px', fontWeight: 800, fontSize: '0.86rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
                    >
                      <Search size={15} />
                      <span>{isRtl ? 'تصفية' : 'Filter'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMoreFilters((v) => !v)}
                      className="btn btn-outline"
                      style={{ minHeight: '42px', padding: '0 0.75rem', fontWeight: 700 }}
                      title={isRtl ? 'فلاتر متقدمة' : 'More filters'}
                    >
                      <SlidersHorizontal size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="btn btn-outline"
                      style={{ minHeight: '42px', padding: '0 0.75rem', fontWeight: 700 }}
                      title={isRtl ? 'إعادة ضبط' : 'Reset'}
                    >
                      <RotateCcw size={15} />
                    </button>
                  </div>
                </div>

                {/* Collapsible Advanced Admin Filters */}
                {showMoreFilters && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                      gap: '0.9rem',
                      marginTop: '1rem',
                      paddingTop: '1rem',
                      borderTop: '1px solid #f4f4f5'
                    }}
                  >
                    <div>
                      <label className="form-label" style={{ fontSize: '0.76rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                        {isRtl ? 'مستوى الخبرة' : 'Career Level'}
                      </label>
                      <select
                        className="form-control"
                        value={filters.careerLevel}
                        onChange={(e) => updateFilter('careerLevel', e.target.value, true)}
                        style={{ minHeight: '40px', fontSize: '0.85rem' }}
                      >
                        <option value="">{isRtl ? 'جميع المستويات' : 'All Levels'}</option>
                        {CAREER_LEVELS.map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.76rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                        {isRtl ? 'القطاع الوظيفي' : 'Category'}
                      </label>
                      <select
                        className="form-control"
                        value={filters.categoryId}
                        onChange={(e) => updateFilter('categoryId', e.target.value, true)}
                        style={{ minHeight: '40px', fontSize: '0.85rem' }}
                      >
                        <option value="">{isRtl ? 'جميع القطاعات' : 'All Categories'}</option>
                        {categories.map((cat) => (
                          <option key={cat._id} value={cat._id}>{getJobDisplayName(cat, isRtl)}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.76rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                        {isRtl ? 'حالة التوفر' : 'Availability'}
                      </label>
                      <select
                        className="form-control"
                        value={filters.availability}
                        onChange={(e) => updateFilter('availability', e.target.value, true)}
                        style={{ minHeight: '40px', fontSize: '0.85rem' }}
                      >
                        <option value="">{isRtl ? 'جميع الحالات' : 'All Statuses'}</option>
                        {AVAILABILITY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{isRtl ? opt.labelAr : opt.labelEn}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.76rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                        {isRtl ? 'حالة الحساب' : 'Account Status'}
                      </label>
                      <select
                        className="form-control"
                        value={filters.accountStatus}
                        onChange={(e) => updateFilter('accountStatus', e.target.value, true)}
                        style={{ minHeight: '40px', fontSize: '0.85rem' }}
                      >
                        <option value="">{isRtl ? 'جميع الحسابات' : 'All Accounts'}</option>
                        <option value="active">{isRtl ? 'نشط (Active)' : 'Active'}</option>
                        <option value="deactivated">{isRtl ? 'معطل (Deactivated)' : 'Deactivated'}</option>
                        <option value="blocked">{isRtl ? 'محظور (Blocked)' : 'Blocked'}</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Active Chips */}
                {activeChips.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center', marginTop: '0.9rem' }}>
                    {activeChips.map((chip) => (
                      <button
                        key={chip.key}
                        type="button"
                        onClick={() => updateFilter(chip.key, '', true)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          padding: '0.2rem 0.6rem',
                          borderRadius: '999px',
                          background: '#000000',
                          color: '#ffffff',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        <span>{chip.label}</span>
                        <X size={12} />
                      </button>
                    ))}
                  </div>
                )}
              </form>
            </div>

            {/* Action & View Toggle Bar */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
                marginBottom: '1rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#09090b' }}>
                  {loading
                    ? (isRtl ? 'جاري التحميل...' : 'Loading...')
                    : (isRtl ? `عرض ${candidates.length} من أصل ${total.toLocaleString()} مرشح` : `Showing ${candidates.length} of ${total.toLocaleString()} candidates`)}
                </span>

                {pinnedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleExportResults('xlsx', true)}
                    disabled={exportingFormat === 'pinned'}
                    className="btn btn-sm"
                    style={{ background: '#000000', color: '#ffffff', border: 'none', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    <Download size={14} />
                    <span>{isRtl ? `تحميل المحددين (${pinnedIds.length})` : `Export Selected (${pinnedIds.length})`}</span>
                  </button>
                )}

                {pinnedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPinnedIds([])}
                    style={{ background: 'none', border: 'none', fontSize: '0.78rem', fontWeight: 700, color: '#71717a', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    {isRtl ? 'إلغاء التحديد' : 'Clear selection'}
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => handleExportResults('xlsx', false)}
                  disabled={Boolean(exportingFormat) || total === 0}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.45rem 0.9rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: total === 0 ? '#d4d4d8' : '#059669',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.8rem',
                    cursor: total === 0 ? 'not-allowed' : 'pointer'
                  }}
                >
                  <FileSpreadsheet size={14} />
                  <span>{exportingFormat === 'xlsx' ? '...' : (isRtl ? 'تصدير كل النتائج Excel' : 'Export All Excel')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportResults('csv', false)}
                  disabled={Boolean(exportingFormat) || total === 0}
                  className="btn btn-outline btn-sm"
                  style={{ fontWeight: 700, fontSize: '0.8rem' }}
                >
                  <Download size={13} />
                  <span>CSV</span>
                </button>

                <select
                  value={limit}
                  onChange={(e) => {
                    const nextLimit = Number(e.target.value)
                    setLimit(nextLimit)
                    executeSearch(filters, 1, nextLimit)
                  }}
                  style={{ padding: '0.38rem 0.55rem', borderRadius: '7px', border: '1px solid #d4d4d8', background: '#fff', fontSize: '0.8rem', fontWeight: 700 }}
                >
                  <option value={12}>{isRtl ? '12 / صفحة' : '12 / page'}</option>
                  <option value={24}>{isRtl ? '24 / صفحة' : '24 / page'}</option>
                  <option value={48}>{isRtl ? '48 / صفحة' : '48 / page'}</option>
                </select>

                <div style={{ display: 'inline-flex', background: '#f4f4f5', borderRadius: '8px', padding: '3px', border: '1px solid #e4e4e7' }}>
                  <button
                    type="button"
                    onClick={() => setViewMode('cards')}
                    style={{
                      border: 'none',
                      borderRadius: '6px',
                      padding: '0.3rem 0.6rem',
                      background: viewMode === 'cards' ? '#000000' : 'transparent',
                      color: viewMode === 'cards' ? '#ffffff' : '#52525b',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <LayoutGrid size={14} />
                    <span>{isRtl ? 'بطاقات VIP' : 'VIP Cards'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    style={{
                      border: 'none',
                      borderRadius: '6px',
                      padding: '0.3rem 0.6rem',
                      background: viewMode === 'table' ? '#000000' : 'transparent',
                      color: viewMode === 'table' ? '#ffffff' : '#52525b',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <Table2 size={14} />
                    <span>{isRtl ? 'جدول' : 'Table'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Results Display */}
            {loading ? (
              <div style={{ padding: '5rem 0', display: 'flex', justifyContent: 'center' }}>
                <LoadingSpinner />
              </div>
            ) : candidates.length === 0 ? (
              <div className="card" style={{ padding: '3rem 1.5rem', textAlign: 'center', borderRadius: '14px' }}>
                <EmptyState
                  icon={Search}
                  title={isRtl ? 'لا توجد نتائج مطابقة' : 'No Candidates Found'}
                  description={isRtl ? 'جرب تعديل خيارات التصفية للوصول لمرشحين أكثر في قاعدة البيانات.' : 'Try adjusting your filters to find more candidates.'}
                />
              </div>
            ) : viewMode === 'cards' ? (
              /* PLATINUM VIP CARDS GRID */
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))',
                  gap: '1.25rem',
                  marginBottom: '2rem'
                }}
              >
                {candidates.map((c) => {
                  const initial = (c.fullName || 'م').trim().charAt(0)
                  const jobTitleText = getJobDisplayName(c.desiredJobId, isRtl)
                  const availMeta = getAvailabilityMeta(c.availabilityStatus)
                  const isPinned = pinnedIds.includes(c._id)
                  const isBlocked = c.accountStatus === 'blocked' || c.userId?.isBlocked

                  return (
                    <div
                      key={c._id}
                      className="card"
                      style={{
                        padding: 0,
                        borderRadius: '14px',
                        border: isPinned ? '2px solid #000000' : '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        overflow: 'hidden',
                        boxShadow: isPinned ? '0 8px 22px rgba(0,0,0,0.08)' : 'var(--shadow-sm)',
                        background: isBlocked ? '#fef2f2' : '#ffffff'
                      }}
                    >
                      {/* Body */}
                      <div style={{ padding: '1.25rem' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem', marginBottom: '1rem' }}>
                          <div
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: '50%',
                              background: '#000000',
                              color: '#ffffff',
                              fontWeight: 800,
                              fontSize: '1.15rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}
                          >
                            {initial}
                          </div>

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', marginBottom: '0.25rem' }}>
                              <h3
                                onClick={() => setDetailCandidate(c)}
                                style={{
                                  margin: 0,
                                  fontSize: '1rem',
                                  fontWeight: 800,
                                  color: '#000000',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  cursor: 'pointer'
                                }}
                              >
                                {c.fullName}
                              </h3>
                              <button
                                type="button"
                                onClick={() => togglePinCandidate(c)}
                                title={isPinned ? (isRtl ? 'إلغاء التحديد' : 'Unselect') : (isRtl ? 'تحديد للتصدير' : 'Select for export')}
                                style={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: '6px',
                                  border: isPinned ? '1.5px solid #000000' : '1px solid #d4d4d8',
                                  background: isPinned ? '#000000' : '#ffffff',
                                  color: isPinned ? '#ffffff' : 'transparent',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  flexShrink: 0
                                }}
                              >
                                <Check size={13} />
                              </button>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  background: '#f4f4f5',
                                  color: '#000000',
                                  padding: '0.16rem 0.55rem',
                                  borderRadius: '5px',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  maxWidth: '100%'
                                }}
                              >
                                <Briefcase size={12} />
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{jobTitleText}</span>
                              </span>
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  fontWeight: 800,
                                  padding: '0.14rem 0.45rem',
                                  borderRadius: '999px',
                                  background: availMeta.bg,
                                  color: availMeta.color,
                                  border: `1px solid ${availMeta.border}`
                                }}
                              >
                                {isRtl ? availMeta.labelAr : availMeta.labelEn}
                              </span>
                              {isBlocked && (
                                <span title="Blocked" style={{ color: '#dc2626', display: 'inline-flex' }}>
                                  <ShieldAlert size={14} />
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Meta Info */}
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.45rem',
                            fontSize: '0.82rem',
                            color: '#3f3f46',
                            paddingTop: '0.75rem',
                            borderTop: '1px solid #f4f4f5'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Phone size={14} style={{ color: '#71717a', flexShrink: 0 }} />
                            <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#000000' }} dir="ltr">{c.phone || '—'}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyPhone(c._id, c.phone)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: copiedId === c._id ? '#059669' : '#71717a', padding: 2 }}
                              title={isRtl ? 'نسخ' : 'Copy'}
                            >
                              {copiedId === c._id ? <Check size={13} /> : <Copy size={13} />}
                            </button>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <MapPin size={14} style={{ color: '#71717a', flexShrink: 0 }} />
                            <span>{c.governorate || 'الشرقية'}{c.area ? ` • ${c.area}` : ''}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Calendar size={14} style={{ color: '#71717a', flexShrink: 0 }} />
                            <span>
                              {isRtl ? 'سنوات الخبرة: ' : 'Experience: '}
                              <strong style={{ color: '#000000' }}>{c.yearsOfExperience ?? 0} {isRtl ? 'سنوات' : 'years'}</strong>
                            </span>
                          </div>
                          {c.careerLevel && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <Award size={14} style={{ color: '#71717a', flexShrink: 0 }} />
                              <span>
                                {isRtl ? 'المستوى المهني: ' : 'Career Level: '}
                                <strong>{c.careerLevel}</strong>
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Platinum Card Footer */}
                      <div
                        style={{
                          padding: '0.85rem 1.25rem',
                          background: '#fafafa',
                          borderTop: '1px solid #e4e4e7',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem'
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setDetailCandidate(c)}
                          className="btn btn-outline btn-sm"
                          style={{
                            flex: 1,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.4rem',
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            padding: '0.52rem 0.75rem',
                            borderRadius: '7px'
                          }}
                        >
                          <Eye size={15} />
                          <span>{isRtl ? 'عرض التفاصيل' : 'View Details'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDownloadSingleCandidate(c._id, c.fullName)}
                          disabled={downloadingId === c._id}
                          className="btn btn-primary btn-sm"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.4rem',
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            padding: '0.52rem 0.85rem',
                            borderRadius: '7px'
                          }}
                          title={isRtl ? 'تحميل ملف Excel فردي (4 أعمدة)' : 'Download single candidate Excel'}
                        >
                          <FileSpreadsheet size={15} />
                          <span>{downloadingId === c._id ? '...' : (isRtl ? 'تحميل Excel' : 'Excel')}</span>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              /* TABLE VIEW */
              <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: '14px', border: '1px solid #e4e4e7', marginBottom: '2rem' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', minWidth: 920, borderCollapse: 'collapse', textAlign: isRtl ? 'right' : 'left', fontSize: '0.86rem' }}>
                    <thead>
                      <tr style={{ background: '#f4f4f5', borderBottom: '1.5px solid #e4e4e7', color: '#3f3f46', fontSize: '0.78rem', fontWeight: 800 }}>
                        <th style={{ padding: '0.85rem 0.75rem', width: 42, textAlign: 'center' }}>#</th>
                        <th style={{ padding: '0.85rem 1rem' }}>{isRtl ? 'المرشح' : 'Candidate'}</th>
                        <th style={{ padding: '0.85rem 1rem' }}>{isRtl ? 'رقم الهاتف' : 'Phone'}</th>
                        <th style={{ padding: '0.85rem 1rem' }}>{isRtl ? 'المسمى الوظيفي' : 'Job Title'}</th>
                        <th style={{ padding: '0.85rem 1rem' }}>{isRtl ? 'مستوى الخبرة' : 'Career Level'}</th>
                        <th style={{ padding: '0.85rem 1rem' }}>{isRtl ? 'الحالة' : 'Status'}</th>
                        <th style={{ padding: '0.85rem 1rem', textAlign: 'center', width: 170 }}>{isRtl ? 'إجراءات' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {candidates.map((c, idx) => {
                        const isPinned = pinnedIds.includes(c._id)
                        const availMeta = getAvailabilityMeta(c.availabilityStatus)
                        return (
                          <tr key={c._id} style={{ borderBottom: '1px solid #f4f4f5', background: isPinned ? '#f4f4f5' : '#ffffff' }}>
                            <td style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>
                              <input type="checkbox" checked={isPinned} onChange={() => togglePinCandidate(c)} />
                            </td>
                            <td style={{ padding: '0.8rem 1rem' }}>
                              <button type="button" onClick={() => setDetailCandidate(c)} style={{ background: 'none', border: 'none', padding: 0, fontWeight: 800, cursor: 'pointer', color: '#000' }}>
                                {c.fullName}
                              </button>
                              <div style={{ fontSize: '0.73rem', color: '#71717a' }}>{c.area || '—'} • {c.governorate || '—'}</div>
                            </td>
                            <td style={{ padding: '0.8rem 1rem', fontFamily: 'monospace', fontWeight: 800 }} dir="ltr">{c.phone}</td>
                            <td style={{ padding: '0.8rem 1rem', fontWeight: 700 }}>{getJobDisplayName(c.desiredJobId, isRtl)}</td>
                            <td style={{ padding: '0.8rem 1rem' }}>{c.careerLevel || '—'}</td>
                            <td style={{ padding: '0.8rem 1rem' }}>
                              <span style={{ fontSize: '0.73rem', fontWeight: 800, padding: '0.18rem 0.55rem', borderRadius: '999px', background: availMeta.bg, color: availMeta.color }}>
                                {isRtl ? availMeta.labelAr : availMeta.labelEn}
                              </span>
                            </td>
                            <td style={{ padding: '0.8rem 1rem', textAlign: 'center' }}>
                              <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                                <button type="button" onClick={() => setDetailCandidate(c)} className="btn btn-outline btn-sm" style={{ padding: '0.3rem 0.55rem' }} title="View">
                                  <Eye size={13} />
                                </button>
                                <button type="button" onClick={() => handleDownloadSingleCandidate(c._id, c.fullName)} disabled={downloadingId === c._id} className="btn btn-primary btn-sm" style={{ padding: '0.3rem 0.6rem', fontSize: '0.76rem' }}>
                                  <FileSpreadsheet size={13} /> Excel
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Pagination */}
            {!loading && totalPages > 1 && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  padding: '1rem',
                  background: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid var(--border)'
                }}
              >
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={(p) => executeSearch(filters, p, limit)}
                />
              </div>
            )}
          </>
        ) : (
          /* ══════════════════════════════════════════════════════════════════
              MODE 2: PLATINUM MULTI-TITLE BULK SEARCH & EXPORT (CART)
             ══════════════════════════════════════════════════════════════════ */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="card" style={{ padding: '1.35rem', borderRadius: '14px', border: '1.5px solid #000000' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Layers size={19} />
                    <span>{isRtl ? 'سلة البحث والتصدير المجمع (حتى 20 مسمى وظيفي)' : 'Multi-Title Bulk Search & Export (up to 20 titles)'}</span>
                  </h2>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: '#52525b' }}>
                    {isRtl
                      ? 'أضف أكثر من مسمى وظيفي ومستوى خبرة والكمية المطلوبة (0 = الكل) ثم صدّرهم دفعة واحدة.'
                      : 'Add multiple job titles, career levels, and quantities (0 = all matching) to export together.'}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <select
                    value={bulkAvailability}
                    onChange={(e) => setBulkAvailability(e.target.value)}
                    className="form-control"
                    style={{ width: 'auto', minHeight: 38, fontSize: '0.82rem', fontWeight: 700 }}
                  >
                    <option value="">{isRtl ? 'جميع حالات التوفر' : 'All Availability'}</option>
                    {AVAILABILITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{isRtl ? opt.labelAr : opt.labelEn}</option>
                    ))}
                  </select>
                  <button type="button" onClick={addBulkRow} className="btn btn-outline btn-sm" style={{ fontWeight: 800 }}>
                    <Plus size={15} />
                    <span>{isRtl ? 'إضافة مسمى' : 'Add Title'}</span>
                  </button>
                </div>
              </div>

              {/* Rows */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                {bulkRows.map((row, idx) => (
                  <div
                    key={row.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(200px, 2.2fr) minmax(170px, 1.3fr) minmax(100px, 0.7fr) auto',
                      gap: '0.65rem',
                      alignItems: 'center',
                      padding: '0.75rem',
                      borderRadius: '10px',
                      background: '#fafafa',
                      border: '1px solid #e4e4e7'
                    }}
                  >
                    <SearchableJobDropdown
                      jobs={jobs}
                      selectedJobId={row.jobId}
                      onSelect={(val) => updateBulkRow(row.id, 'jobId', val)}
                      isRtl={isRtl}
                      placeholder={isRtl ? `المسمى #${idx + 1}...` : `Job title #${idx + 1}...`}
                      excludedIds={selectedBulkJobIds.filter((id) => String(id) !== String(row.jobId))}
                    />
                    <select
                      className="form-control"
                      value={row.careerLevel}
                      onChange={(e) => updateBulkRow(row.id, 'careerLevel', e.target.value)}
                      style={{ minHeight: '42px', fontSize: '0.84rem', fontWeight: 600 }}
                    >
                      <option value="">{isRtl ? 'كل مستويات الخبرة' : 'All Career Levels'}</option>
                      {CAREER_LEVELS.map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
                    </select>
                    <input
                      type="number"
                      min={0}
                      max={2000}
                      className="form-control"
                      value={row.quantity}
                      onChange={(e) => updateBulkRow(row.id, 'quantity', e.target.value)}
                      placeholder={isRtl ? '0 = الكل' : '0 = All'}
                      title={isRtl ? 'العدد المطلوب (0 = كل المتاحين)' : 'Quantity (0 = all matching)'}
                      style={{ minHeight: '42px', fontSize: '0.86rem', fontWeight: 700, textAlign: 'center' }}
                    />
                    <button
                      type="button"
                      onClick={() => removeBulkRow(row.id)}
                      className="btn btn-outline btn-sm"
                      style={{ minHeight: '42px', color: '#dc2626', borderColor: '#fecaca', padding: '0 0.7rem' }}
                      title={isRtl ? 'حذف' : 'Remove'}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Export Format Cards (exact Platinum Cart options) */}
              <div style={{ marginTop: '1.25rem', paddingTop: '1.15rem', borderTop: '1px solid #e4e4e7' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.65rem' }}>
                  {isRtl ? 'اختر صيغة ملف التصدير (جميعها بالأعمدة الأربعة فقط):' : 'Choose export format (all 4 columns only):'}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                  {[
                    { id: 'multi_sheet', icon: FileSpreadsheet, titleAr: 'ملف Excel متعدد الصفحات', titleEn: 'Multi-Sheet Excel', descAr: 'كل مسمى وظيفي في شيت مستقل', descEn: 'Each job title in its own tab' },
                    { id: 'single_sheet', icon: Layers, titleAr: 'ملف Excel صفحة واحدة', titleEn: 'Single Combined Sheet', descAr: 'جميع المرشحين في جدول واحد', descEn: 'All candidates in one sheet' },
                    { id: 'zip', icon: FolderArchive, titleAr: 'أرشيف مضغوط (ZIP)', titleEn: 'ZIP Archive', descAr: 'ملف Excel منفصل لكل تخصص', descEn: 'Separate .xlsx file per title' }
                  ].map((opt) => {
                    const Icon = opt.icon
                    const active = bulkFormat === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBulkFormat(opt.id)}
                        style={{
                          textAlign: isRtl ? 'right' : 'left',
                          padding: '0.85rem 1rem',
                          borderRadius: '10px',
                          border: active ? '2px solid #000000' : '1px solid #d4d4d8',
                          background: active ? '#f4f4f5' : '#ffffff',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.75rem'
                        }}
                      >
                        <Icon size={20} color="#000000" />
                        <div>
                          <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#000000' }}>
                            {isRtl ? opt.titleAr : opt.titleEn}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#52525b' }}>
                            {isRtl ? opt.descAr : opt.descEn}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Bulk Actions */}
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.25rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={handleBulkPreview}
                  disabled={bulkLoadingPreview}
                  className="btn btn-outline"
                  style={{ fontWeight: 800 }}
                >
                  <Search size={16} />
                  <span>{bulkLoadingPreview ? (isRtl ? 'جاري الفحص...' : 'Checking...') : (isRtl ? 'معاينة الأعداد المتاحة' : 'Preview Counts')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleBulkExport}
                  disabled={bulkExporting}
                  className="btn btn-primary"
                  style={{ fontWeight: 900, background: '#059669', borderColor: '#059669', padding: '0.65rem 1.5rem' }}
                >
                  <Download size={17} />
                  <span>{bulkExporting ? (isRtl ? 'جاري التصدير...' : 'Exporting...') : (isRtl ? 'تصدير الآن' : 'Export Now')}</span>
                </button>
              </div>
            </div>

            {/* Bulk Preview Results */}
            {bulkPreview && (
              <div className="card" style={{ padding: '1.25rem', borderRadius: '14px' }}>
                <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <CheckCircle2 size={18} color="#059669" />
                  <span>{isRtl ? 'معاينة التوفر حسب المسمى الوظيفي' : 'Availability Preview by Title'}</span>
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '0.9rem' }}>
                  {bulkPreview.map((item, idx) => (
                    <div key={`${item.jobId}-${idx}`} style={{ padding: '0.95rem', borderRadius: '10px', border: '1px solid #e4e4e7', background: '#fafafa' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <strong style={{ fontSize: '0.92rem' }}>{item.job ? getJobDisplayName(item.job, isRtl) : item.jobId}</strong>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '0.15rem 0.55rem', borderRadius: '999px', background: item.availableCount > 0 ? '#dcfce7' : '#fee2e2', color: item.availableCount > 0 ? '#15803d' : '#b91c1c' }}>
                          {item.availableCount} {isRtl ? 'متاح' : 'found'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#52525b', marginBottom: '0.55rem' }}>
                        {item.careerLevel || (isRtl ? 'كل المستويات' : 'All Levels')}
                      </div>
                      {item.preview?.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', borderTop: '1px solid #e4e4e7', paddingTop: '0.5rem' }}>
                          {item.preview.map((p) => (
                            <div key={p._id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem' }}>
                              <span style={{ fontWeight: 700 }}>{p.fullName}</span>
                              <span style={{ fontFamily: 'monospace', color: '#52525b' }} dir="ltr">{p.phone}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Platinum Dark-Header Single Candidate Detail Modal */}
      <PlatinumCandidateModal
        candidate={detailCandidate}
        isRtl={isRtl}
        onClose={() => setDetailCandidate(null)}
        onCopyPhone={handleCopyPhone}
        copiedId={copiedId}
        onDownloadSingle={handleDownloadSingleCandidate}
        downloadingId={downloadingId}
        onDownloadCv={handleDownloadCv}
        onStatusChange={handleStatusChange}
        onToggleCartPin={togglePinCandidate}
        isPinned={detailCandidate ? pinnedIds.includes(detailCandidate._id) : false}
      />
    </div>
  )
}
