import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search,
  SlidersHorizontal,
  Download,
  FileSpreadsheet,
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
  Award,
  GraduationCap,
  FileText,
  Mail,
  Users,
  ShieldAlert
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

function SearchableJobDropdown({ jobs, selectedJobId, onSelect, isRtl }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const wrapperRef = useRef(null)

  const selectedJob = useMemo(
    () => jobs.find((j) => String(j._id) === String(selectedJobId)),
    [jobs, selectedJobId]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return jobs
    return jobs.filter((j) => {
      const en = (j.name || '').toLowerCase()
      const ar = (j.nameAr || '').toLowerCase()
      const cat = (j.categoryId?.nameAr || j.categoryId?.name || '').toLowerCase()
      return en.includes(q) || ar.includes(q) || cat.includes(q)
    })
  }, [jobs, query])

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
          fontSize: '0.875rem',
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
            ? (isRtl ? (selectedJob.nameAr || selectedJob.name) : (selectedJob.name || selectedJob.nameAr))
            : (isRtl ? 'جميع المسميات الوظيفية' : 'All Job Titles')}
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
            zIndex: 200,
            background: '#ffffff',
            border: '1.5px solid #000000',
            borderRadius: '10px',
            boxShadow: '0 14px 32px rgba(0,0,0,0.12)',
            padding: '0.5rem',
            maxHeight: '300px',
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
                padding: '0.5rem 0.65rem',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: !selectedJobId ? 800 : 500,
                background: !selectedJobId ? '#f4f4f5' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <span>{isRtl ? 'جميع المسميات الوظيفية' : 'All Job Titles'}</span>
              {!selectedJobId && <Check size={14} />}
            </div>

            {filtered.length === 0 ? (
              <div style={{ padding: '0.85rem', textAlign: 'center', fontSize: '0.82rem', color: '#71717a' }}>
                {isRtl ? 'لا توجد مسميات مطابقة' : 'No matching job titles'}
              </div>
            ) : (
              filtered.map((j) => {
                const isSel = String(j._id) === String(selectedJobId)
                const catName = isRtl ? (j.categoryId?.nameAr || j.categoryId?.name) : (j.categoryId?.name || j.categoryId?.nameAr)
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
                        {isRtl ? (j.nameAr || j.name) : (j.name || j.nameAr)}
                      </div>
                      {catName && (
                        <div style={{ fontSize: '0.7rem', color: '#71717a' }}>{catName}</div>
                      )}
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

function getAvailabilityMeta(status) {
  return AVAILABILITY_OPTIONS.find((o) => o.value === status) || AVAILABILITY_OPTIONS[4]
}

function AdminCandidateQuickModal({ candidate, isRtl, onClose, onCopyPhone, copiedId, onDownloadCv, onStatusChange }) {
  if (!candidate) return null

  const jobList = []
  if (candidate.desiredJobId) {
    jobList.push({
      priority: 1,
      title: isRtl ? (candidate.desiredJobId.nameAr || candidate.desiredJobId.name) : (candidate.desiredJobId.name || candidate.desiredJobId.nameAr),
      level: candidate.careerLevel || ''
    })
  }
  if (candidate.secondJobId) {
    jobList.push({
      priority: 2,
      title: isRtl ? (candidate.secondJobId.nameAr || candidate.secondJobId.name) : (candidate.secondJobId.name || candidate.secondJobId.nameAr),
      level: candidate.secondCareerLevel || ''
    })
  }
  if (candidate.thirdJobId) {
    jobList.push({
      priority: 3,
      title: isRtl ? (candidate.thirdJobId.nameAr || candidate.thirdJobId.name) : (candidate.thirdJobId.name || candidate.thirdJobId.nameAr),
      level: candidate.thirdCareerLevel || ''
    })
  }

  const availMeta = getAvailabilityMeta(candidate.availabilityStatus)
  const cleanPhone = (candidate.phone || '').replace(/[\s\-+]/g, '')
  const waNum = cleanPhone.startsWith('0') ? `20${cleanPhone.slice(1)}` : cleanPhone

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(9, 9, 11, 0.55)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1rem'
      }}
    >
      <div
        className="card modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 620,
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '1.5rem',
          borderRadius: '16px',
          border: '1.5px solid #000000',
          background: '#ffffff'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 900, color: '#000000', margin: 0 }}>
                {candidate.fullName}
              </h2>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '0.18rem 0.55rem',
                  borderRadius: '999px',
                  background: availMeta.bg,
                  color: availMeta.color,
                  border: `1px solid ${availMeta.border}`
                }}
              >
                {isRtl ? availMeta.labelAr : availMeta.labelEn}
              </span>
              {candidate.accountStatus && candidate.accountStatus !== 'active' && (
                <StatusBadge status={candidate.accountStatus} />
              )}
            </div>
            <div style={{ fontSize: '0.88rem', color: '#52525b', fontWeight: 600 }}>
              {jobList[0]?.title || (isRtl ? 'بدون مسمى وظيفي' : 'No job title')}
              {candidate.categoryId ? ` · ${isRtl ? (candidate.categoryId.nameAr || candidate.categoryId.name) : (candidate.categoryId.name || candidate.categoryId.nameAr)}` : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: '8px',
              border: '1px solid #e4e4e7',
              background: '#fafafa',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Contact Bar */}
        <div
          style={{
            background: '#fafafa',
            border: '1px solid #e4e4e7',
            borderRadius: '12px',
            padding: '0.9rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1.25rem'
          }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#71717a' }}>
              {isRtl ? 'رقم الهاتف' : 'Phone Number'}
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#000000', fontFamily: 'monospace', direction: 'ltr' }}>
              {candidate.phone}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => onCopyPhone(candidate._id, candidate.phone)}
              className="btn btn-outline btn-sm"
              style={{ fontWeight: 700 }}
            >
              {copiedId === candidate._id ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedId === candidate._id ? (isRtl ? 'تم النسخ' : 'Copied') : (isRtl ? 'نسخ' : 'Copy')}</span>
            </button>
            <a
              href={`tel:${candidate.phone}`}
              className="btn btn-sm"
              style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', fontWeight: 700 }}
            >
              <Phone size={14} />
              <span>{isRtl ? 'اتصال' : 'Call'}</span>
            </a>
            <a
              href={`https://wa.me/${waNum}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm"
              style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', fontWeight: 700 }}
            >
              <MessageCircle size={14} />
              <span>{isRtl ? 'واتساب' : 'WhatsApp'}</span>
            </a>
          </div>
        </div>

        {/* Job Titles & Career Levels */}
        {jobList.length > 0 && (
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#3f3f46', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Briefcase size={14} />
              <span>{isRtl ? 'المسميات الوظيفية ومستويات الخبرة' : 'Job Titles & Career Levels'}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {jobList.map((item) => (
                <div
                  key={item.priority}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #e4e4e7',
                    background: item.priority === 1 ? '#f4f4f5' : '#ffffff'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        padding: '0.12rem 0.45rem',
                        borderRadius: '4px',
                        background: item.priority === 1 ? '#000000' : item.priority === 2 ? '#e0e7ff' : '#fef3c7',
                        color: item.priority === 1 ? '#ffffff' : item.priority === 2 ? '#3730a3' : '#92400e'
                      }}
                    >
                      #{item.priority}
                    </span>
                    <strong style={{ fontSize: '0.88rem', color: '#09090b' }}>{item.title}</strong>
                  </div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#52525b' }}>
                    {item.level || (isRtl ? 'غير محدد' : 'Not specified')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Meta Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div style={{ padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#71717a', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <MapPin size={12} /> {isRtl ? 'الموقع' : 'Location'}
            </div>
            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#09090b', marginTop: 2 }}>
              {candidate.area || '—'}{candidate.governorate ? `، ${candidate.governorate}` : ''}
            </div>
          </div>

          <div style={{ padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#71717a', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <Award size={12} /> {isRtl ? 'سنوات الخبرة' : 'Experience'}
            </div>
            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#09090b', marginTop: 2 }}>
              {candidate.yearsOfExperience ?? 0} {isRtl ? 'سنوات' : 'years'}
            </div>
          </div>

          <div style={{ padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#71717a', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <GraduationCap size={12} /> {isRtl ? 'المؤهل' : 'Qualification'}
            </div>
            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#09090b', marginTop: 2 }}>
              {candidate.qualification || '—'}
            </div>
          </div>

          <div style={{ padding: '0.65rem 0.75rem', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#71717a', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <Mail size={12} /> {isRtl ? 'البريد الإلكتروني' : 'Email'}
            </div>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#09090b', marginTop: 2, wordBreak: 'break-all' }}>
              {candidate.email || '—'}
            </div>
          </div>
        </div>

        {/* Skills */}
        {Array.isArray(candidate.skills) && candidate.skills.length > 0 && (
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#3f3f46', marginBottom: '0.45rem' }}>
              {isRtl ? 'المهارات' : 'Skills'}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {candidate.skills.map((s, idx) => (
                <span
                  key={idx}
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    padding: '0.2rem 0.55rem',
                    borderRadius: '6px',
                    background: '#f4f4f5',
                    border: '1px solid #e4e4e7',
                    color: '#18181b'
                  }}
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Quick Status Change */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            padding: '0.8rem 1rem',
            borderRadius: '10px',
            background: '#fafafa',
            border: '1px solid #e4e4e7',
            marginBottom: '1.25rem'
          }}
        >
          <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#18181b' }}>
            {isRtl ? 'تغيير حالة التوفر فوراً:' : 'Quick Availability Update:'}
          </span>
          <select
            value={candidate.availabilityStatus || 'Available'}
            onChange={(e) => onStatusChange(candidate._id, e.target.value)}
            className="form-control"
            style={{ width: 'auto', minWidth: 160, minHeight: 36, fontSize: '0.84rem', fontWeight: 700 }}
          >
            {AVAILABILITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {isRtl ? opt.labelAr : opt.labelEn}
              </option>
            ))}
          </select>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {candidate.cvUrl && (
              <button
                type="button"
                onClick={() => onDownloadCv(candidate)}
                className="btn btn-outline btn-sm"
                style={{ fontWeight: 700 }}
              >
                <FileText size={14} />
                <span>{isRtl ? 'تحميل السيرة الذاتية' : 'Download CV'}</span>
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link
              to={`/admin/candidates/${candidate._id}`}
              className="btn btn-primary btn-sm"
              style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <ExternalLink size={14} />
              <span>{isRtl ? 'فتح الملف الكامل والتعديل' : 'Open Full Profile'}</span>
            </Link>
            <button type="button" onClick={onClose} className="btn btn-outline btn-sm" style={{ fontWeight: 700 }}>
              {isRtl ? 'إغلاق' : 'Close'}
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

  const [jobs, setJobs] = useState([])
  const [categories, setCategories] = useState([])
  const [candidates, setCandidates] = useState([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1)
  const [limit, setLimit] = useState(Number(searchParams.get('limit')) || 25)
  const [loading, setLoading] = useState(true)
  const [exportingFormat, setExportingFormat] = useState(null)
  const [showFilters, setShowFilters] = useState(true)
  const [viewMode, setViewMode] = useState('table') // 'table' | 'cards'
  const [quickCandidate, setQuickCandidate] = useState(null)
  const [copiedId, setCopiedId] = useState(null)

  const [filters, setFilters] = useState({
    keyword: searchParams.get('keyword') || '',
    jobId: searchParams.get('jobId') || '',
    categoryId: searchParams.get('categoryId') || '',
    careerLevel: searchParams.get('careerLevel') || '',
    expRange: searchParams.get('expRange') || '',
    availability: searchParams.get('availability') || '',
    accountStatus: searchParams.get('accountStatus') || '',
    governorate: searchParams.get('governorate') || ''
  })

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

  const syncUrlParams = useCallback((f, targetPage, targetLimit) => {
    const next = new URLSearchParams()
    if (f.keyword.trim()) next.set('keyword', f.keyword.trim())
    if (f.jobId) next.set('jobId', f.jobId)
    if (f.categoryId) next.set('categoryId', f.categoryId)
    if (f.careerLevel) next.set('careerLevel', f.careerLevel)
    if (f.expRange) next.set('expRange', f.expRange)
    if (f.availability) next.set('availability', f.availability)
    if (f.accountStatus) next.set('accountStatus', f.accountStatus)
    if (f.governorate) next.set('governorate', f.governorate)
    if (targetPage > 1) next.set('page', String(targetPage))
    if (targetLimit !== 25) next.set('limit', String(targetLimit))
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
      syncUrlParams(activeFilters, targetPage, targetLimit)
    } catch (err) {
      showToast(
        err.response?.data?.message || (isRtl ? 'تعذر تنفيذ البحث' : 'Failed to execute search'),
        'error'
      )
    } finally {
      setLoading(false)
    }
  }, [buildQueryParams, isRtl, limit, showToast, syncUrlParams])

  // Initial fetch on mount
  useEffect(() => {
    executeSearch(filters, page, limit)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault()
    executeSearch(filters, 1, limit)
  }

  const updateFilterAndSearch = (key, value) => {
    const next = { ...filters, [key]: value }
    setFilters(next)
    if (key !== 'keyword') {
      executeSearch(next, 1, limit)
    }
  }

  const handleResetFilters = () => {
    const empty = {
      keyword: '',
      jobId: '',
      categoryId: '',
      careerLevel: '',
      expRange: '',
      availability: '',
      accountStatus: '',
      governorate: ''
    }
    setFilters(empty)
    executeSearch(empty, 1, limit)
  }

  const handleExport = async (format = 'xlsx') => {
    try {
      setExportingFormat(format)
      const params = { ...buildQueryParams(filters, undefined, 5000), format }
      const res = await adminApi.exportCandidates(params)
      const mime = format === 'csv'
        ? 'text/csv;charset=utf-8;'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      const blob = new Blob([res.data], { type: mime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `asher_admin_candidates_${new Date().toISOString().slice(0, 10)}.${format}`
      a.click()
      URL.revokeObjectURL(url)
      showToast(
        isRtl
          ? `تم تصدير النتائج بنجاح (${format.toUpperCase()}) بالأعمدة الأربعة الأساسية فقط`
          : `Exported results (${format.toUpperCase()}) with the 4 core columns`,
        'success'
      )
    } catch (err) {
      let msg = isRtl ? 'فشل تصدير الملف' : 'Export failed'
      if (err.response?.data instanceof Blob) {
        try {
          const parsed = JSON.parse(await err.response.data.text())
          if (parsed.message) msg = parsed.message
        } catch (_) {}
      } else if (err.response?.data?.message) {
        msg = err.response.data.message
      }
      showToast(msg, 'error')
    } finally {
      setExportingFormat(null)
    }
  }

  const handleCopyPhone = async (id, phone) => {
    try {
      await navigator.clipboard.writeText(phone || '')
      setCopiedId(id)
      showToast(isRtl ? 'تم نسخ رقم الهاتف' : 'Phone number copied', 'success')
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800)
    } catch (_) {
      showToast(isRtl ? 'تعذر النسخ' : 'Copy failed', 'error')
    }
  }

  const handleStatusChange = async (candidateId, newStatus) => {
    try {
      await adminApi.updateCandidateStatus(candidateId, newStatus)
      setCandidates((prev) =>
        prev.map((c) => (c._id === candidateId ? { ...c, availabilityStatus: newStatus } : c))
      )
      setQuickCandidate((prev) =>
        prev && prev._id === candidateId ? { ...prev, availabilityStatus: newStatus } : prev
      )
      showToast(isRtl ? 'تم تحديث حالة التوفر' : 'Availability status updated', 'success')
    } catch (err) {
      showToast(err.response?.data?.message || (isRtl ? 'فشل تحديث الحالة' : 'Update failed'), 'error')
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
    } catch (err) {
      showToast(isRtl ? 'ملف السيرة الذاتية غير متوفر حالياً' : 'CV file is not available right now', 'error')
    }
  }

  // Active filter chips
  const activeChips = useMemo(() => {
    const chips = []
    if (filters.keyword.trim()) {
      chips.push({ key: 'keyword', label: `${isRtl ? 'بحث' : 'Query'}: ${filters.keyword.trim()}` })
    }
    if (filters.jobId) {
      const j = jobs.find((item) => String(item._id) === String(filters.jobId))
      chips.push({
        key: 'jobId',
        label: `${isRtl ? 'الوظيفة' : 'Job'}: ${j ? (isRtl ? (j.nameAr || j.name) : (j.name || j.nameAr)) : filters.jobId}`
      })
    }
    if (filters.categoryId) {
      const c = categories.find((item) => String(item._id) === String(filters.categoryId))
      chips.push({
        key: 'categoryId',
        label: `${isRtl ? 'القطاع' : 'Category'}: ${c ? (isRtl ? (c.nameAr || c.name) : (c.name || c.nameAr)) : filters.categoryId}`
      })
    }
    if (filters.careerLevel) {
      chips.push({ key: 'careerLevel', label: `${isRtl ? 'المستوى' : 'Level'}: ${filters.careerLevel}` })
    }
    if (filters.expRange) {
      const er = EXP_RANGES.find((r) => r.value === filters.expRange)
      chips.push({ key: 'expRange', label: `${isRtl ? 'الخبرة' : 'Exp'}: ${er ? (isRtl ? er.labelAr : er.labelEn) : filters.expRange}` })
    }
    if (filters.availability) {
      const av = getAvailabilityMeta(filters.availability)
      chips.push({ key: 'availability', label: `${isRtl ? 'التوفر' : 'Availability'}: ${isRtl ? av.labelAr : av.labelEn}` })
    }
    if (filters.accountStatus) {
      chips.push({ key: 'accountStatus', label: `${isRtl ? 'الحساب' : 'Account'}: ${filters.accountStatus}` })
    }
    if (filters.governorate) {
      chips.push({ key: 'governorate', label: `${isRtl ? 'المحافظة' : 'Governorate'}: ${filters.governorate}` })
    }
    return chips
  }, [categories, filters, isRtl, jobs])

  const removeChip = (key) => {
    const next = { ...filters, [key]: '' }
    setFilters(next)
    executeSearch(next, 1, limit)
  }

  return (
    <div style={{ padding: 'clamp(1.25rem, 3vw, 2rem) 0 3.5rem', background: '#fafafa', minHeight: '88vh' }}>
      <div className="container" style={{ maxWidth: '1400px' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.5rem'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '0.2rem 0.55rem',
                  borderRadius: '6px',
                  background: '#000000',
                  color: '#ffffff'
                }}
              >
                {isRtl ? 'صلاحيات مدير النظام · بلا حدود' : 'Super Admin · Unlimited Access'}
              </span>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  padding: '0.18rem 0.6rem',
                  borderRadius: '999px',
                  background: '#ffffff',
                  border: '1px solid #e4e4e7',
                  color: '#18181b',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem'
                }}
              >
                <Users size={13} />
                {loading ? '…' : `${total.toLocaleString()} ${isRtl ? 'مرشح مطابق' : 'matching candidates'}`}
              </span>
            </div>
            <h1 style={{ fontSize: 'clamp(1.4rem, 3vw, 1.85rem)', fontWeight: 900, color: '#000000', margin: 0, lineHeight: 1.2 }}>
              {isRtl ? 'مركز البحث الشامل في المرشحين' : 'Super Admin Candidate Search Center'}
            </h1>
            <p style={{ color: '#52525b', fontSize: '0.9rem', margin: '0.35rem 0 0' }}>
              {isRtl
                ? 'ابحث فوراً في كامل قاعدة البيانات حسب المسمى أو مستوى الخبرة أو الحالة أو الهاتف مع تصدير نظيف (4 أعمدة فقط).'
                : 'Search the entire candidate database by job title, career level, status, or phone with clean 4-column export.'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleExport('xlsx')}
              disabled={Boolean(exportingFormat) || total === 0}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.6rem 1.15rem',
                borderRadius: '9px',
                border: 'none',
                background: total === 0 ? '#d4d4d8' : '#059669',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.86rem',
                cursor: total === 0 || exportingFormat ? 'not-allowed' : 'pointer',
                boxShadow: total > 0 ? '0 2px 8px rgba(5,150,105,0.28)' : 'none'
              }}
              title={isRtl ? 'تصدير النتائج بالأعمدة الأربعة (الاسم، الهاتف، الوظيفة، مستوى الخبرة)' : 'Export 4 core columns to Excel'}
            >
              <FileSpreadsheet size={16} />
              <span>
                {exportingFormat === 'xlsx'
                  ? (isRtl ? 'جاري التصدير...' : 'Exporting...')
                  : (isRtl ? 'تصدير Excel' : 'Export Excel')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleExport('csv')}
              disabled={Boolean(exportingFormat) || total === 0}
              className="btn btn-outline btn-sm"
              style={{ padding: '0.6rem 0.95rem', fontWeight: 700, background: '#ffffff' }}
            >
              <Download size={15} />
              <span>{exportingFormat === 'csv' ? '...' : 'CSV'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              className="btn btn-outline btn-sm"
              style={{ padding: '0.6rem 0.95rem', fontWeight: 700, background: '#ffffff' }}
            >
              <SlidersHorizontal size={15} />
              <span>{isRtl ? (showFilters ? 'إخفاء الفلاتر' : 'إظهار الفلاتر') : (showFilters ? 'Hide Filters' : 'Filters')}</span>
            </button>
          </div>
        </div>

        {/* Search & Filters Card */}
        <div
          className="card"
          style={{
            padding: '1.25rem',
            marginBottom: '1.25rem',
            borderRadius: '14px',
            border: '1.5px solid #e4e4e7',
            background: '#ffffff',
            boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
          }}
        >
          <form onSubmit={handleSubmit}>
            {/* Primary Keyword Row */}
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'stretch' }}>
              <div style={{ position: 'relative', flex: '1 1 280px' }}>
                <Search
                  size={18}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    [isRtl ? 'right' : 'left']: '14px',
                    transform: 'translateY(-50%)',
                    color: '#71717a',
                    pointerEvents: 'none'
                  }}
                />
                <input
                  type="text"
                  value={filters.keyword}
                  onChange={(e) => setFilters((prev) => ({ ...prev, keyword: e.target.value }))}
                  placeholder={
                    isRtl
                      ? 'ابحث بالاسم، رقم الهاتف، البريد الإلكتروني، المنطقة، أو المهارات...'
                      : 'Search by name, phone, email, area, or skills...'
                  }
                  style={{
                    width: '100%',
                    minHeight: '46px',
                    padding: isRtl ? '0.6rem 2.75rem 0.6rem 2.5rem' : '0.6rem 2.5rem 0.6rem 2.75rem',
                    borderRadius: '10px',
                    border: '1.5px solid #000000',
                    fontSize: '0.94rem',
                    fontWeight: 600,
                    color: '#000000',
                    background: '#ffffff',
                    outline: 'none'
                  }}
                />
                {filters.keyword && (
                  <button
                    type="button"
                    onClick={() => updateFilterAndSearch('keyword', '')}
                    style={{
                      position: 'absolute',
                      top: '50%',
                      [isRtl ? 'left' : 'right']: '10px',
                      transform: 'translateY(-50%)',
                      border: 'none',
                      background: '#f4f4f5',
                      borderRadius: '50%',
                      width: 24,
                      height: 24,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                    title={isRtl ? 'مسح' : 'Clear'}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{
                  minHeight: '46px',
                  padding: '0 1.75rem',
                  borderRadius: '10px',
                  fontWeight: 800,
                  fontSize: '0.94rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem'
                }}
              >
                <Search size={17} />
                <span>{isRtl ? 'بحث' : 'Search'}</span>
              </button>

              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="btn btn-outline"
                  style={{ minHeight: '46px', borderRadius: '10px', fontWeight: 700, padding: '0 1rem' }}
                  title={isRtl ? 'إعادة ضبط جميع الفلاتر' : 'Reset all filters'}
                >
                  <RotateCcw size={15} />
                  <span>{isRtl ? 'مسح الفلاتر' : 'Reset'}</span>
                </button>
              )}
            </div>

            {/* Advanced Filters Grid */}
            {showFilters && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 205px), 1fr))',
                  gap: '0.9rem',
                  marginTop: '1.1rem',
                  paddingTop: '1.1rem',
                  borderTop: '1px solid #f4f4f5'
                }}
              >
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#3f3f46', marginBottom: '0.35rem' }}>
                    {isRtl ? 'المسمى الوظيفي' : 'Job Title'}
                  </label>
                  <SearchableJobDropdown
                    jobs={jobs}
                    selectedJobId={filters.jobId}
                    onSelect={(val) => updateFilterAndSearch('jobId', val)}
                    isRtl={isRtl}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#3f3f46', marginBottom: '0.35rem' }}>
                    {isRtl ? 'مستوى الخبرة' : 'Career Level'}
                  </label>
                  <select
                    className="form-control"
                    value={filters.careerLevel}
                    onChange={(e) => updateFilterAndSearch('careerLevel', e.target.value)}
                    style={{ minHeight: '42px', borderRadius: '8px', fontWeight: 600 }}
                  >
                    <option value="">{isRtl ? 'كل المستويات' : 'All Levels'}</option>
                    {CAREER_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>{lvl}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#3f3f46', marginBottom: '0.35rem' }}>
                    {isRtl ? 'القطاع الوظيفي' : 'Category'}
                  </label>
                  <select
                    className="form-control"
                    value={filters.categoryId}
                    onChange={(e) => updateFilterAndSearch('categoryId', e.target.value)}
                    style={{ minHeight: '42px', borderRadius: '8px', fontWeight: 600 }}
                  >
                    <option value="">{isRtl ? 'كل القطاعات' : 'All Categories'}</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {isRtl ? (cat.nameAr || cat.name) : (cat.name || cat.nameAr)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#3f3f46', marginBottom: '0.35rem' }}>
                    {isRtl ? 'سنوات الخبرة' : 'Experience Years'}
                  </label>
                  <select
                    className="form-control"
                    value={filters.expRange}
                    onChange={(e) => updateFilterAndSearch('expRange', e.target.value)}
                    style={{ minHeight: '42px', borderRadius: '8px', fontWeight: 600 }}
                  >
                    {EXP_RANGES.map((r) => (
                      <option key={r.value} value={r.value}>{isRtl ? r.labelAr : r.labelEn}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#3f3f46', marginBottom: '0.35rem' }}>
                    {isRtl ? 'حالة التوفر' : 'Availability'}
                  </label>
                  <select
                    className="form-control"
                    value={filters.availability}
                    onChange={(e) => updateFilterAndSearch('availability', e.target.value)}
                    style={{ minHeight: '42px', borderRadius: '8px', fontWeight: 600 }}
                  >
                    <option value="">{isRtl ? 'جميع الحالات' : 'All Statuses'}</option>
                    {AVAILABILITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{isRtl ? opt.labelAr : opt.labelEn}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#3f3f46', marginBottom: '0.35rem' }}>
                    {isRtl ? 'المحافظة' : 'Governorate'}
                  </label>
                  <select
                    className="form-control"
                    value={filters.governorate}
                    onChange={(e) => updateFilterAndSearch('governorate', e.target.value)}
                    style={{ minHeight: '42px', borderRadius: '8px', fontWeight: 600 }}
                  >
                    <option value="">{isRtl ? 'كل المحافظات' : 'All Governorates'}</option>
                    {UNIQUE_GOVERNORATES.map((g) => (
                      <option key={g.value} value={g.value}>{isRtl ? g.labelAr : g.labelEn}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, color: '#3f3f46', marginBottom: '0.35rem' }}>
                    {isRtl ? 'حالة الحساب' : 'Account Status'}
                  </label>
                  <select
                    className="form-control"
                    value={filters.accountStatus}
                    onChange={(e) => updateFilterAndSearch('accountStatus', e.target.value)}
                    style={{ minHeight: '42px', borderRadius: '8px', fontWeight: 600 }}
                  >
                    <option value="">{isRtl ? 'كل الحسابات' : 'All Accounts'}</option>
                    <option value="active">{isRtl ? 'نشط (Active)' : 'Active'}</option>
                    <option value="deactivated">{isRtl ? 'معطل (Deactivated)' : 'Deactivated'}</option>
                    <option value="blocked">{isRtl ? 'محظور (Blocked)' : 'Blocked'}</option>
                  </select>
                </div>
              </div>
            )}

            {/* Active Filter Chips */}
            {activeChips.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', marginTop: '1rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#71717a' }}>
                  {isRtl ? 'الفلاتر النشطة:' : 'Active filters:'}
                </span>
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => removeChip(chip.key)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.22rem 0.6rem',
                      borderRadius: '999px',
                      background: '#000000',
                      color: '#ffffff',
                      fontSize: '0.76rem',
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

        {/* Results Toolbar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '0.85rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#18181b' }}>
              {loading
                ? (isRtl ? 'جاري البحث...' : 'Searching...')
                : (isRtl
                    ? `عرض ${candidates.length} من أصل ${total.toLocaleString()} نتيجة`
                    : `Showing ${candidates.length} of ${total.toLocaleString()} results`)}
            </span>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#52525b', background: '#f4f4f5', padding: '0.18rem 0.55rem', borderRadius: '6px' }}>
              {isRtl ? 'التصدير يشمل: الاسم، الهاتف، المسمى الوظيفي، مستوى الخبرة' : 'Export columns: Name, Phone, Job Title, Career Level'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <select
              value={limit}
              onChange={(e) => {
                const newLimit = Number(e.target.value)
                setLimit(newLimit)
                executeSearch(filters, 1, newLimit)
              }}
              style={{
                padding: '0.35rem 0.6rem',
                borderRadius: '7px',
                border: '1px solid #d4d4d8',
                background: '#ffffff',
                fontSize: '0.8rem',
                fontWeight: 700
              }}
              aria-label="Rows per page"
            >
              <option value={15}>{isRtl ? '15 / صفحة' : '15 / page'}</option>
              <option value={25}>{isRtl ? '25 / صفحة' : '25 / page'}</option>
              <option value={50}>{isRtl ? '50 / صفحة' : '50 / page'}</option>
            </select>

            <div
              style={{
                display: 'inline-flex',
                background: '#f4f4f5',
                borderRadius: '8px',
                padding: '3px',
                border: '1px solid #e4e4e7'
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode('table')}
                style={{
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.32rem 0.6rem',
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
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                style={{
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.32rem 0.6rem',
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
                <span>{isRtl ? 'بطاقات' : 'Cards'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Results Area */}
        {loading ? (
          <div className="card" style={{ padding: '4rem 1rem', textAlign: 'center', borderRadius: '14px' }}>
            <LoadingSpinner />
          </div>
        ) : candidates.length === 0 ? (
          <div className="card" style={{ padding: '2rem', borderRadius: '14px' }}>
            <EmptyState
              icon={Search}
              title={isRtl ? 'لا توجد نتائج مطابقة للبحث' : 'No matching candidates'}
              description={isRtl ? 'جرب تعديل كلمات البحث أو إزالة بعض الفلاتر للحصول على نتائج أكثر.' : 'Try changing keywords or clearing some filters to see more results.'}
            />
            {activeChips.length > 0 && (
              <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>
                <button type="button" onClick={handleResetFilters} className="btn btn-primary btn-sm">
                  <RotateCcw size={14} />
                  <span>{isRtl ? 'عرض جميع المرشحين' : 'Show All Candidates'}</span>
                </button>
              </div>
            )}
          </div>
        ) : viewMode === 'table' ? (
          <div
            className="card"
            style={{
              padding: 0,
              overflow: 'hidden',
              borderRadius: '14px',
              border: '1px solid #e4e4e7',
              background: '#ffffff'
            }}
          >
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', minWidth: 940, borderCollapse: 'collapse', textAlign: isRtl ? 'right' : 'left', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ background: '#f4f4f5', borderBottom: '1.5px solid #e4e4e7', color: '#3f3f46', fontSize: '0.78rem', fontWeight: 800 }}>
                    <th style={{ padding: '0.85rem 0.75rem', width: 46, textAlign: 'center' }}>#</th>
                    <th style={{ padding: '0.85rem 1rem' }}>{isRtl ? 'المرشح' : 'Candidate'}</th>
                    <th style={{ padding: '0.85rem 1rem' }}>{isRtl ? 'رقم الهاتف والتواصل' : 'Phone & Contact'}</th>
                    <th style={{ padding: '0.85rem 1rem' }}>{isRtl ? 'المسمى الوظيفي' : 'Job Title'}</th>
                    <th style={{ padding: '0.85rem 1rem' }}>{isRtl ? 'مستوى الخبرة' : 'Career Level'}</th>
                    <th style={{ padding: '0.85rem 1rem' }}>{isRtl ? 'المسميات الإضافية' : 'Other Titles'}</th>
                    <th style={{ padding: '0.85rem 1rem' }}>{isRtl ? 'الحالة' : 'Availability'}</th>
                    <th style={{ padding: '0.85rem 1rem', textAlign: 'center', width: 120 }}>{isRtl ? 'إجراءات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((c, idx) => {
                    const rowNum = (page - 1) * limit + idx + 1
                    const primaryTitle = c.desiredJobId
                      ? (isRtl ? (c.desiredJobId.nameAr || c.desiredJobId.name) : (c.desiredJobId.name || c.desiredJobId.nameAr))
                      : (isRtl ? 'غير محدد' : 'N/A')
                    const secondTitle = c.secondJobId
                      ? (isRtl ? (c.secondJobId.nameAr || c.secondJobId.name) : (c.secondJobId.name || c.secondJobId.nameAr))
                      : null
                    const thirdTitle = c.thirdJobId
                      ? (isRtl ? (c.thirdJobId.nameAr || c.thirdJobId.name) : (c.thirdJobId.name || c.thirdJobId.nameAr))
                      : null
                    const cleanPhone = (c.phone || '').replace(/[\s\-+]/g, '')
                    const waNum = cleanPhone.startsWith('0') ? `20${cleanPhone.slice(1)}` : cleanPhone
                    const availMeta = getAvailabilityMeta(c.availabilityStatus)
                    const isBlocked = c.accountStatus === 'blocked' || c.userId?.isBlocked

                    return (
                      <tr
                        key={c._id}
                        style={{
                          borderBottom: '1px solid #f4f4f5',
                          background: isBlocked ? '#fef2f2' : idx % 2 === 0 ? '#ffffff' : '#fcfcfd',
                          transition: 'background 0.12s'
                        }}
                        onMouseEnter={(e) => { if (!isBlocked) e.currentTarget.style.background = '#f8fafc' }}
                        onMouseLeave={(e) => { if (!isBlocked) e.currentTarget.style.background = idx % 2 === 0 ? '#ffffff' : '#fcfcfd' }}
                      >
                        <td style={{ padding: '0.8rem 0.75rem', textAlign: 'center', fontWeight: 700, color: '#71717a' }}>
                          {rowNum}
                        </td>
                        <td style={{ padding: '0.8rem 1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => setQuickCandidate(c)}
                              style={{
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                fontWeight: 800,
                                color: '#09090b',
                                cursor: 'pointer',
                                textAlign: isRtl ? 'right' : 'left'
                              }}
                            >
                              {c.fullName}
                            </button>
                            {isBlocked && (
                              <span title={isRtl ? 'محظور' : 'Blocked'} style={{ color: '#dc2626', display: 'inline-flex' }}>
                                <ShieldAlert size={13} />
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#71717a', marginTop: 2 }}>
                            {c.area || '—'}{c.governorate ? ` · ${c.governorate}` : ''}
                            {typeof c.yearsOfExperience === 'number' ? ` · ${c.yearsOfExperience} ${isRtl ? 'سنة' : 'yrs'}` : ''}
                          </div>
                        </td>
                        <td style={{ padding: '0.8rem 1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                            <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.88rem', color: '#09090b', direction: 'ltr' }}>
                              {c.phone}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyPhone(c._id, c.phone)}
                              title={isRtl ? 'نسخ' : 'Copy'}
                              style={{
                                width: 26,
                                height: 26,
                                borderRadius: '6px',
                                border: '1px solid #e4e4e7',
                                background: '#ffffff',
                                color: copiedId === c._id ? '#059669' : '#52525b',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer'
                              }}
                            >
                              {copiedId === c._id ? <Check size={12} /> : <Copy size={12} />}
                            </button>
                            <a
                              href={`tel:${c.phone}`}
                              title={isRtl ? 'اتصال' : 'Call'}
                              style={{
                                width: 26,
                                height: 26,
                                borderRadius: '6px',
                                background: '#eff6ff',
                                color: '#2563eb',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              <Phone size={12} />
                            </a>
                            <a
                              href={`https://wa.me/${waNum}`}
                              target="_blank"
                              rel="noreferrer"
                              title={isRtl ? 'واتساب' : 'WhatsApp'}
                              style={{
                                width: 26,
                                height: 26,
                                borderRadius: '6px',
                                background: '#ecfdf5',
                                color: '#059669',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              <MessageCircle size={12} />
                            </a>
                          </div>
                        </td>
                        <td style={{ padding: '0.8rem 1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, color: '#18181b' }}>{primaryTitle}</span>
                            {c.matchPriority && (
                              <span
                                style={{
                                  fontSize: '0.67rem',
                                  fontWeight: 800,
                                  padding: '0.08rem 0.38rem',
                                  borderRadius: '4px',
                                  background: c.matchPriority === 1 ? '#dcfce7' : c.matchPriority === 2 ? '#dbeafe' : '#fef3c7',
                                  color: c.matchPriority === 1 ? '#15803d' : c.matchPriority === 2 ? '#1d4ed8' : '#b45309'
                                }}
                              >
                                #{c.matchPriority}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '0.8rem 1rem', fontWeight: 600, color: '#3f3f46' }}>
                          {c.careerLevel || '—'}
                        </td>
                        <td style={{ padding: '0.8rem 1rem', fontSize: '0.8rem', color: '#52525b' }}>
                          {secondTitle || thirdTitle ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                              {secondTitle && <span>2: {secondTitle}</span>}
                              {thirdTitle && <span>3: {thirdTitle}</span>}
                            </div>
                          ) : '—'}
                        </td>
                        <td style={{ padding: '0.8rem 1rem' }}>
                          <select
                            value={c.availabilityStatus || 'Available'}
                            onChange={(e) => handleStatusChange(c._id, e.target.value)}
                            style={{
                              padding: '0.28rem 0.45rem',
                              borderRadius: '999px',
                              border: `1px solid ${availMeta.border}`,
                              background: availMeta.bg,
                              color: availMeta.color,
                              fontSize: '0.75rem',
                              fontWeight: 800,
                              cursor: 'pointer'
                            }}
                          >
                            {AVAILABILITY_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {isRtl ? opt.labelAr : opt.labelEn}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td style={{ padding: '0.8rem 1rem', textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                            <button
                              type="button"
                              onClick={() => setQuickCandidate(c)}
                              title={isRtl ? 'معاينة سريعة' : 'Quick preview'}
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: '7px',
                                border: '1px solid #d4d4d8',
                                background: '#ffffff',
                                color: '#09090b',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer'
                              }}
                            >
                              <Eye size={14} />
                            </button>
                            <Link
                              to={`/admin/candidates/${c._id}`}
                              title={isRtl ? 'الملف الكامل' : 'Full profile'}
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: '7px',
                                background: '#000000',
                                color: '#ffffff',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              <ExternalLink size={14} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div style={{ padding: '1rem', borderTop: '1px solid #f4f4f5', display: 'flex', justifyContent: 'center' }}>
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={(p) => executeSearch(filters, p, limit)}
                />
              </div>
            )}
          </div>
        ) : (
          /* Card Grid View */
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 310px), 1fr))', gap: '1rem' }}>
              {candidates.map((c) => {
                const primaryTitle = c.desiredJobId
                  ? (isRtl ? (c.desiredJobId.nameAr || c.desiredJobId.name) : (c.desiredJobId.name || c.desiredJobId.nameAr))
                  : (isRtl ? 'غير محدد' : 'N/A')
                const availMeta = getAvailabilityMeta(c.availabilityStatus)
                const cleanPhone = (c.phone || '').replace(/[\s\-+]/g, '')
                const waNum = cleanPhone.startsWith('0') ? `20${cleanPhone.slice(1)}` : cleanPhone

                return (
                  <div
                    key={c._id}
                    className="card"
                    style={{
                      padding: '1.15rem',
                      borderRadius: '14px',
                      border: '1px solid #e4e4e7',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '0.85rem',
                      background: '#ffffff'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.4rem' }}>
                        <button
                          type="button"
                          onClick={() => setQuickCandidate(c)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            fontSize: '1rem',
                            fontWeight: 900,
                            color: '#000000',
                            cursor: 'pointer',
                            textAlign: isRtl ? 'right' : 'left'
                          }}
                        >
                          {c.fullName}
                        </button>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            padding: '0.15rem 0.5rem',
                            borderRadius: '999px',
                            background: availMeta.bg,
                            color: availMeta.color,
                            border: `1px solid ${availMeta.border}`,
                            flexShrink: 0
                          }}
                        >
                          {isRtl ? availMeta.labelAr : availMeta.labelEn}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#27272a', marginBottom: '0.2rem' }}>
                        {primaryTitle}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#71717a', marginBottom: '0.6rem' }}>
                        {c.careerLevel || (isRtl ? 'مستوى الخبرة غير محدد' : 'Level not specified')}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', fontSize: '0.76rem', color: '#52525b' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <MapPin size={12} /> {c.area || '—'}{c.governorate ? `، ${c.governorate}` : ''}
                        </span>
                        <span>·</span>
                        <span>{c.yearsOfExperience ?? 0} {isRtl ? 'سنة' : 'yrs'}</span>
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid #f4f4f5', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.86rem', direction: 'ltr' }}>
                        {c.phone}
                      </span>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          onClick={() => handleCopyPhone(c._id, c.phone)}
                          style={{ width: 28, height: 28, borderRadius: '7px', border: '1px solid #e4e4e7', background: '#fafafa', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                        >
                          {copiedId === c._id ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                        </button>
                        <a
                          href={`tel:${c.phone}`}
                          style={{ width: 28, height: 28, borderRadius: '7px', background: '#eff6ff', color: '#2563eb', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Phone size={13} />
                        </a>
                        <a
                          href={`https://wa.me/${waNum}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ width: 28, height: 28, borderRadius: '7px', background: '#ecfdf5', color: '#059669', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <MessageCircle size={13} />
                        </a>
                        <Link
                          to={`/admin/candidates/${c._id}`}
                          style={{ width: 28, height: 28, borderRadius: '7px', background: '#000000', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <ExternalLink size={13} />
                        </Link>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {totalPages > 1 && (
              <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center' }}>
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={(p) => executeSearch(filters, p, limit)}
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Quick Preview Modal */}
      <AdminCandidateQuickModal
        candidate={quickCandidate}
        isRtl={isRtl}
        onClose={() => setQuickCandidate(null)}
        onCopyPhone={handleCopyPhone}
        copiedId={copiedId}
        onDownloadCv={handleDownloadCv}
        onStatusChange={handleStatusChange}
      />
    </div>
  )
}
