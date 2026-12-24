import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  Users,
  Briefcase,
  ChevronDown,
  X,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  CheckCircle2
} from 'lucide-react'
import { statsApi } from '../../api/stats.api'
import { getSimilarJobs } from '../../utils/similarJobs'

/**
 * Public Homepage Live Candidate Availability Checker
 * Placed directly beneath the 3 Hero counters.
 * - Shows aggregated counts only (no PII).
 * - Only lists / recommends job titles with >= 1 available candidate.
 * - Dynamically updates the "Similar Jobs" section whenever the selected title changes.
 */
export default function PublicJobAvailabilityChecker({ jobs = [], isRtl = true }) {
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight

  const [availabilityCounts, setAvailabilityCounts] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedJobId, setSelectedJobId] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const pickerRef = useRef(null)

  // Fetch public aggregated availability counts with silent retry on cold start
  useEffect(() => {
    let mounted = true
    let timer = null

    const load = (attempt = 0) => {
      statsApi
        .getJobAvailability()
        .then((res) => {
          if (!mounted) return
          const data = res?.data?.data
          if (data && typeof data === 'object') {
            setAvailabilityCounts(data)
            setLoading(false)
          } else if (attempt < 4) {
            timer = setTimeout(() => load(attempt + 1), 1500 * (attempt + 1))
          } else {
            setAvailabilityCounts({})
            setLoading(false)
          }
        })
        .catch(() => {
          if (!mounted) return
          if (attempt < 4) {
            timer = setTimeout(() => load(attempt + 1), 1500 * (attempt + 1))
          } else {
            setAvailabilityCounts({})
            setLoading(false)
          }
        })
    }

    load(0)
    return () => {
      mounted = false
      if (timer) clearTimeout(timer)
    }
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    const onOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [])

  // Only job titles that currently have >= 1 available candidate, sorted by count desc
  const availableJobs = useMemo(() => {
    if (!availabilityCounts || !Array.isArray(jobs) || jobs.length === 0) return []
    return jobs
      .map((job) => ({
        ...job,
        availableCount: availabilityCounts[String(job._id)] || 0
      }))
      .filter((job) => job.availableCount >= 1)
      .sort((a, b) => b.availableCount - a.availableCount)
  }, [jobs, availabilityCounts])

  // Auto-select the top available job title on initial load so visitors immediately see live data
  useEffect(() => {
    if (!selectedJobId && availableJobs.length > 0) {
      setSelectedJobId(String(availableJobs[0]._id))
    }
  }, [availableJobs, selectedJobId])

  const selectedJob = useMemo(
    () => availableJobs.find((j) => String(j._id) === String(selectedJobId)) || null,
    [availableJobs, selectedJobId]
  )

  const filteredDropdownJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return availableJobs
    return availableJobs.filter(
      (j) =>
        (j.nameAr || '').toLowerCase().includes(q) ||
        (j.name || '').toLowerCase().includes(q) ||
        (j.categoryId?.nameAr || j.categoryId?.name || '').toLowerCase().includes(q)
    )
  }, [availableJobs, searchQuery])

  // Similar jobs strictly with >= 1 available candidate, falling back to same category if needed
  const similarJobs = useMemo(() => {
    if (!selectedJob || availableJobs.length <= 1) return []
    const excluded = new Set([String(selectedJob._id)])
    let matches = getSimilarJobs(selectedJob, availableJobs, excluded, 8)

    if (matches.length < 4) {
      const matchIds = new Set(matches.map((m) => String(m._id)))
      const catId = String(selectedJob.categoryId?._id || selectedJob.categoryId || '')
      if (catId) {
        const sameCat = availableJobs.filter(
          (j) =>
            !excluded.has(String(j._id)) &&
            !matchIds.has(String(j._id)) &&
            String(j.categoryId?._id || j.categoryId || '') === catId
        )
        matches = [...matches, ...sameCat].slice(0, 8)
      }
    }

    return matches.map((j) => ({
      ...j,
      availableCount: availabilityCounts?.[String(j._id)] || 0
    }))
  }, [selectedJob, availableJobs, availabilityCounts])

  // Don't render an empty section if the API failed completely with 0 jobs
  if (!loading && availableJobs.length === 0) return null

  return (
    <section
      style={{
        background: 'linear-gradient(180deg, #09090b 0%, #141418 100%)',
        color: '#ffffff',
        padding: '0 0 clamp(2.5rem, 5vw, 3.5rem)',
        borderBottom: '1px solid rgba(255,255,255,0.1)'
      }}
    >
      <div className="container">
        <div
          style={{
            background: '#ffffff',
            color: '#09090b',
            borderRadius: '18px',
            padding: 'clamp(1.25rem, 3.5vw, 2rem)',
            boxShadow: '0 24px 50px rgba(0, 0, 0, 0.35)',
            border: '1px solid #e4e4e7'
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '0.75rem',
              marginBottom: '1.25rem'
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  color: '#065f46',
                  background: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  padding: '0.2rem 0.65rem',
                  borderRadius: '999px',
                  marginBottom: '0.5rem'
                }}
              >
                <CheckCircle2 size={13} />
                <span>{isRtl ? 'بيانات مباشرة من قاعدة البيانات' : 'Live Database Availability'}</span>
              </div>
              <h2
                style={{
                  fontSize: 'clamp(1.15rem, 3vw, 1.45rem)',
                  fontWeight: 900,
                  margin: 0,
                  color: '#000000',
                  letterSpacing: '-0.015em'
                }}
              >
                {isRtl
                  ? 'افحص عدد المرشحين المتاحين لأي وظيفة الآن'
                  : 'Check Available Candidates for Any Job Title'}
              </h2>
              <p style={{ fontSize: '0.86rem', color: '#52525b', margin: '0.25rem 0 0' }}>
                {isRtl
                  ? 'اختر المسمى الوظيفي لمعرفة عدد الكوادر المتاحة فوراً والوظائف المشابهة المتوفرة.'
                  : 'Select an available job title to instantly see matching candidate counts and similar roles.'}
              </p>
            </div>
          </div>

          {/* Searchable Selector + Live Count Card */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
              gap: '1rem',
              alignItems: 'stretch'
            }}
          >
            {/* Selector Column */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: '0.6rem'
              }}
            >
              <label
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  color: '#18181b',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}
              >
                <Briefcase size={15} />
                <span>{isRtl ? 'اختر المسمى الوظيفي المتاح' : 'Select Available Job Title'}</span>
              </label>

              <div ref={pickerRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setDropdownOpen((o) => !o)}
                  style={{
                    width: '100%',
                    minHeight: '50px',
                    padding: '0.7rem 0.95rem',
                    borderRadius: '11px',
                    border: '2px solid #000000',
                    background: '#fafafa',
                    color: '#000000',
                    fontSize: '0.96rem',
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    cursor: loading ? 'wait' : 'pointer',
                    textAlign: isRtl ? 'right' : 'left'
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {loading
                      ? isRtl
                        ? 'جاري تحميل الوظائف المتاحة...'
                        : 'Loading available roles...'
                      : selectedJob
                      ? isRtl
                        ? selectedJob.nameAr || selectedJob.name
                        : selectedJob.name || selectedJob.nameAr
                      : isRtl
                      ? '-- اختر وظيفة --'
                      : '-- Choose a job title --'}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}>
                    {selectedJob && searchQuery && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation()
                          setSearchQuery('')
                        }}
                        style={{ display: 'inline-flex', color: '#71717a' }}
                      >
                        <X size={15} />
                      </span>
                    )}
                    <ChevronDown size={18} />
                  </div>
                </button>

                {dropdownOpen && !loading && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      left: 0,
                      right: 0,
                      zIndex: 120,
                      background: '#ffffff',
                      border: '2px solid #000000',
                      borderRadius: '12px',
                      boxShadow: '0 18px 40px rgba(0,0,0,0.18)',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      maxHeight: '300px'
                    }}
                  >
                    <div style={{ padding: '0.55rem', borderBottom: '1px solid #e4e4e7', position: 'relative' }}>
                      <Search
                        size={15}
                        style={{
                          position: 'absolute',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          [isRtl ? 'right' : 'left']: '1rem',
                          color: '#71717a',
                          pointerEvents: 'none'
                        }}
                      />
                      <input
                        type="text"
                        autoFocus
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={isRtl ? 'ابحث باسم الوظيفة...' : 'Search job title...'}
                        style={{
                          width: '100%',
                          padding: isRtl ? '0.5rem 2.1rem 0.5rem 0.7rem' : '0.5rem 0.7rem 0.5rem 2.1rem',
                          borderRadius: '8px',
                          border: '1px solid #d4d4d8',
                          fontSize: '0.88rem',
                          fontWeight: 600,
                          outline: 'none'
                        }}
                      />
                    </div>
                    <div style={{ overflowY: 'auto', maxHeight: '235px' }}>
                      {filteredDropdownJobs.length === 0 ? (
                        <div style={{ padding: '1rem', textAlign: 'center', fontSize: '0.84rem', color: '#71717a' }}>
                          {isRtl ? 'لا توجد وظائف مطابقة' : 'No matching job titles'}
                        </div>
                      ) : (
                        filteredDropdownJobs.map((job) => {
                          const active = String(job._id) === String(selectedJobId)
                          return (
                            <button
                              key={job._id}
                              type="button"
                              onClick={() => {
                                setSelectedJobId(String(job._id))
                                setDropdownOpen(false)
                                setSearchQuery('')
                              }}
                              style={{
                                width: '100%',
                                padding: '0.62rem 0.85rem',
                                border: 'none',
                                borderBottom: '1px solid #f4f4f5',
                                background: active ? '#000000' : '#ffffff',
                                color: active ? '#ffffff' : '#09090b',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.5rem',
                                cursor: 'pointer',
                                fontSize: '0.88rem',
                                fontWeight: 700,
                                textAlign: isRtl ? 'right' : 'left'
                              }}
                            >
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {isRtl ? job.nameAr || job.name : job.name || job.nameAr}
                              </span>
                              <span
                                style={{
                                  fontSize: '0.72rem',
                                  fontWeight: 800,
                                  padding: '0.12rem 0.5rem',
                                  borderRadius: '999px',
                                  background: active ? 'rgba(255,255,255,0.18)' : '#ecfdf5',
                                  color: active ? '#4ade80' : '#065f46',
                                  flexShrink: 0
                                }}
                              >
                                {job.availableCount.toLocaleString('en-US')} {isRtl ? 'متاح' : 'avail.'}
                              </span>
                            </button>
                          )
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ fontSize: '0.76rem', color: '#71717a', fontWeight: 600 }}>
                {isRtl
                  ? `يعرض فقط المسميات التي بها مرشح واحد متاح على الأقل (${availableJobs.length} مسمى متوفر).`
                  : `Showing only positions with at least 1 available candidate (${availableJobs.length} titles).`}
              </div>
            </div>

            {/* Live Count Result Card */}
            <div
              style={{
                background: '#09090b',
                color: '#ffffff',
                borderRadius: '14px',
                padding: '1.15rem 1.35rem',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: '13px',
                    background: 'rgba(74, 222, 128, 0.14)',
                    border: '1px solid rgba(74, 222, 128, 0.35)',
                    color: '#4ade80',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <Users size={26} />
                </div>
                <div>
                  <div style={{ fontSize: 'clamp(1.7rem, 4vw, 2.2rem)', fontWeight: 900, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums' }}>
                    {loading ? '—' : selectedJob ? selectedJob.availableCount.toLocaleString('en-US') : '0'}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#d4d4d8', fontWeight: 700, marginTop: '0.2rem' }}>
                    {selectedJob
                      ? isRtl
                        ? `مرشح متاح لمسمى "${selectedJob.nameAr || selectedJob.name}"`
                        : `available for "${selectedJob.name || selectedJob.nameAr}"`
                      : isRtl
                      ? 'اختر وظيفة لعرض العدد المتاح'
                      : 'Select a job title'}
                  </div>
                </div>
              </div>

              <Link
                to="/login"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.6rem 1.05rem',
                  borderRadius: '9px',
                  background: '#ffffff',
                  color: '#000000',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  textDecoration: 'none',
                  whiteSpace: 'nowrap'
                }}
              >
                <span>{isRtl ? 'دخول الشركات للتواصل' : 'Employer Login'}</span>
                <ArrowIcon size={15} />
              </Link>
            </div>
          </div>

          {/* Dynamic Similar Jobs Section */}
          {selectedJob && similarJobs.length > 0 && (
            <div style={{ marginTop: '1.35rem', paddingTop: '1.2rem', borderTop: '1px solid #e4e4e7' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.86rem',
                  fontWeight: 800,
                  color: '#09090b',
                  marginBottom: '0.8rem'
                }}
              >
                <Sparkles size={15} />
                <span>
                  {isRtl
                    ? `وظائف مشابهة لـ "${selectedJob.nameAr || selectedJob.name}"`
                    : `Similar Jobs to "${selectedJob.name || selectedJob.nameAr}"`}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 190px), 1fr))',
                  gap: '0.65rem'
                }}
              >
                {similarJobs.map((sJob) => (
                  <button
                    key={sJob._id}
                    type="button"
                    onClick={() => setSelectedJobId(String(sJob._id))}
                    style={{
                      background: '#fafafa',
                      border: '1px solid #e4e4e7',
                      borderRadius: '11px',
                      padding: '0.75rem 0.9rem',
                      textAlign: isRtl ? 'right' : 'left',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                      transition: 'all 0.14s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#000000'
                      e.currentTarget.style.background = '#f4f4f5'
                      e.currentTarget.style.transform = 'translateY(-1px)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#e4e4e7'
                      e.currentTarget.style.background = '#fafafa'
                      e.currentTarget.style.transform = 'none'
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.86rem',
                        fontWeight: 800,
                        color: '#09090b',
                        lineHeight: 1.35
                      }}
                    >
                      {isRtl ? sJob.nameAr || sJob.name : sJob.name || sJob.nameAr}
                    </span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        fontSize: '0.76rem',
                        fontWeight: 800,
                        color: '#065f46'
                      }}
                    >
                      <Users size={12} />
                      <span>
                        {sJob.availableCount.toLocaleString('en-US')}{' '}
                        {isRtl ? 'مرشح متاح' : 'available'}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
