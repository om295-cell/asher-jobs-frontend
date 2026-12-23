import React, { useEffect, useState, useMemo, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Phone,
  Briefcase,
  User,
  CheckCircle2,
  AlertTriangle,
  MessageCircle,
  Mail,
  Copy,
  Check,
  ExternalLink,
  Edit3,
  ArrowRight,
  Search
} from 'lucide-react'
import { jobPostLinkApi } from '../../api/jobPostLink.api'
import { jobsApi } from '../../api/jobs.api'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

const PHONE_STORAGE_KEY = 'asher_quick_apply_phone'
const SUPPORT_PHONE = '+201556454666'
const SUPPORT_WA_DIGITS = '201556454666'

const CAREER_LEVELS = [
  'مبتدئ (1-3 سنوات)',
  'متوسط (3-5 سنوات)',
  'متقدم (5-7 سنوات)',
  'صاحب خبره كبيره (أكثر من 7 سنوات)'
]

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

function sanitizeDigits(val = '') {
  return String(val)
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/\D/g, '')
}

export default function QuickApplyPage() {
  const { slug } = useParams()

  const [postLoading, setPostLoading] = useState(true)
  const [post, setPost] = useState(null)
  const [postError, setPostError] = useState('')

  // System job catalog (loaded lazily when user needs to fill new-applicant fields)
  const [systemJobs, setSystemJobs] = useState([])
  const [jobSearch, setJobSearch] = useState('')
  const [jobDropdownOpen, setJobDropdownOpen] = useState(false)
  const jobPickerRef = useRef(null)

  // Saved phone state
  const [phone, setPhone] = useState('')
  const [phoneLocked, setPhoneLocked] = useState(false) // true when pre-filled from browser memory until user clicks Edit
  const [checkingPhone, setCheckingPhone] = useState(false)
  const [phoneState, setPhoneState] = useState({
    checkedFor: '',
    isValid: false,
    isSuspicious: false,
    existsInDb: false,
    message: ''
  })

  // Selected target job title (from the WhatsApp post)
  const [selectedJobTitle, setSelectedJobTitle] = useState('')

  // Extra fields shown ONLY when valid phone is NOT stored in DB
  const [fullName, setFullName] = useState('')
  const [systemJobId, setSystemJobId] = useState('')
  const [careerLevel, setCareerLevel] = useState('')
  const [confirmed, setConfirmed] = useState(false)

  // Submission state
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [contactResult, setContactResult] = useState(null)
  const [emailCopied, setEmailCopied] = useState(false)

  // Load post metadata & browser-remembered phone
  useEffect(() => {
    setPostLoading(true)
    jobPostLinkApi.getPublicPost(slug)
      .then((res) => {
        const data = res.data?.data
        setPost(data)
        if (data?.jobTitles?.length === 1) {
          setSelectedJobTitle(data.jobTitles[0])
        }
      })
      .catch((err) => {
        setPostError(err.response?.data?.message || 'عذراً، رابط التقديم غير متاح أو انتهت صلاحيته.')
      })
      .finally(() => setPostLoading(false))

    try {
      const saved = sanitizeDigits(localStorage.getItem(PHONE_STORAGE_KEY) || '')
      if (saved.length === 11 && /^01[0125]/.test(saved)) {
        setPhone(saved)
        setPhoneLocked(true)
      }
    } catch {}
  }, [slug])

  // Close job dropdown on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (jobPickerRef.current && !jobPickerRef.current.contains(e.target)) {
        setJobDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  // Check phone against backend whenever 11 valid digits are entered
  const runPhoneCheck = async (targetPhone) => {
    const clean = sanitizeDigits(targetPhone)
    if (!post || clean.length !== 11) return

    setCheckingPhone(true)
    setSubmitError('')
    try {
      const res = await jobPostLinkApi.checkPhone(slug, clean)
      const data = res.data?.data || {}
      setPhoneState({
        checkedFor: clean,
        isValid: Boolean(data.isValid),
        isSuspicious: Boolean(data.isSuspicious),
        existsInDb: Boolean(data.existsInDb),
        message: data.message || ''
      })

      if (data.isValid) {
        try {
          localStorage.setItem(PHONE_STORAGE_KEY, clean)
        } catch {}

        // If NOT stored in DB, fetch system job catalog for the extra fields
        if (!data.existsInDb && systemJobs.length === 0) {
          jobsApi.getJobs().then(jRes => {
            setSystemJobs(jRes.data?.data || [])
          }).catch(() => {})
        }
      }
    } catch (err) {
      setPhoneState({
        checkedFor: clean,
        isValid: false,
        isSuspicious: false,
        existsInDb: false,
        message: err.response?.data?.message || 'تعذر التحقق من رقم الهاتف حالياً، يرجى المحاولة مرة أخرى.'
      })
    } finally {
      setCheckingPhone(false)
    }
  }

  useEffect(() => {
    if (!post) return
    const clean = sanitizeDigits(phone)
    if (clean.length === 11 && clean !== phoneState.checkedFor) {
      runPhoneCheck(clean)
    } else if (clean.length < 11 && phoneState.checkedFor) {
      setPhoneState({ checkedFor: '', isValid: false, isSuspicious: false, existsInDb: false, message: '' })
    }
  }, [phone, post])

  const handlePhoneChange = (e) => {
    const raw = sanitizeDigits(e.target.value)
    // Strictly allow only 11 digits max
    const next = raw.slice(0, 11)
    setPhone(next)
    setSubmitError('')
  }

  const showNewUserFields = phoneState.isValid && !phoneState.existsInDb && phoneState.checkedFor === phone

  const filteredSystemJobs = useMemo(() => {
    const q = jobSearch.trim().toLowerCase()
    if (!q) return systemJobs
    return systemJobs.filter(j =>
      (j.nameAr || '').toLowerCase().includes(q) ||
      (j.name || '').toLowerCase().includes(q)
    )
  }, [jobSearch, systemJobs])

  const selectedSystemJobObj = useMemo(
    () => systemJobs.find(j => j._id === systemJobId) || null,
    [systemJobs, systemJobId]
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')

    const cleanPhone = sanitizeDigits(phone)
    if (cleanPhone.length !== 11 || !/^01[0125][0-9]{8}$/.test(cleanPhone)) {
      setPhoneState({
        checkedFor: cleanPhone,
        isValid: false,
        isSuspicious: false,
        existsInDb: false,
        message: `يرجى إدخال رقم هاتف مصري صحيح مكون من 11 رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015، أو تواصل مع ${SUPPORT_PHONE} لتأكيد الرقم وإضافته للأرقام المعتمدة.`
      })
      return
    }

    if (!phoneState.isValid) {
      setSubmitError(phoneState.message || 'يرجى التحقق من رقم الهاتف أولاً.')
      return
    }

    if (!selectedJobTitle) {
      setSubmitError('يرجى اختيار المسمى الوظيفي الذي ترغب في التقديم عليه.')
      return
    }

    if (showNewUserFields) {
      if (fullName.trim().split(/\s+/).length < 2) {
        setSubmitError('يرجى إدخال الاسم بالكامل (ثنائياً على الأقل).')
        return
      }
      if (!systemJobId) {
        setSubmitError('يرجى اختيار مسماك الوظيفي من القائمة.')
        return
      }
      if (!careerLevel) {
        setSubmitError('يرجى اختيار مستوى الخبرة.')
        return
      }
      if (!confirmed) {
        setSubmitError('يرجى تأكيد أن جميع بياناتك صحيحة.')
        return
      }
    }

    try {
      setSubmitting(true)
      const res = await jobPostLinkApi.apply(slug, {
        phone: cleanPhone,
        selectedJobTitle,
        ...(showNewUserFields
          ? {
              fullName: fullName.trim(),
              systemJobId,
              careerLevel,
              confirmed
            }
          : {})
      })

      const data = res.data?.data
      setContactResult(data)

      // Save phone in browser for easy apply next time
      try {
        localStorage.setItem(PHONE_STORAGE_KEY, cleanPhone)
      } catch {}

      // Step 6 / Step 9: If WhatsApp contact exists, redirect automatically (and keep fallback button visible!)
      if (data?.whatsappUrl) {
        setTimeout(() => {
          window.location.href = data.whatsappUrl
        }, 250)
      }
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'حدث خطأ أثناء تنفيذ الطلب، يرجى المحاولة مرة أخرى.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCopyEmail = () => {
    if (!contactResult?.email) return
    navigator.clipboard?.writeText(contactResult.email).then(() => {
      setEmailCopied(true)
      setTimeout(() => setEmailCopied(false), 2000)
    }).catch(() => {})
  }

  const phonePrefixInvalid = phone.length >= 3 && !/^01[0125]/.test(phone)

  return (
    <div
      dir="rtl"
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(circle at top, #18181b 0%, #09090b 65%, #000000 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem 0.9rem'
      }}
    >
      {/* Popup Card */}
      <div
        style={{
          width: '100%',
          maxWidth: 480,
          background: '#ffffff',
          borderRadius: '20px',
          boxShadow: '0 30px 70px rgba(0,0,0,0.45)',
          overflow: 'hidden',
          border: '1px solid rgba(255,255,255,0.2)'
        }}
      >
        {/* Top Brand Bar */}
        <div
          style={{
            background: '#000000',
            color: '#ffffff',
            padding: '1.15rem 1.35rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: '10px',
                background: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px',
                flexShrink: 0,
                overflow: 'hidden'
              }}
            >
              <img
                src="/logo.png"
                alt="عاشر جوبز"
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            </div>
            <div>
              <div style={{ fontSize: '1.02rem', fontWeight: 900, lineHeight: 1.15 }}>عاشر جوبز</div>
              <div style={{ fontSize: '0.72rem', color: '#a1a1aa', fontWeight: 600 }}>التقديم السريع على الوظيفة</div>
            </div>
          </div>
          <Link to="/" style={{ fontSize: '0.74rem', color: '#d4d4d8', textDecoration: 'none', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            الرئيسية
            <ArrowRight size={13} style={{ transform: 'rotate(180deg)' }} />
          </Link>
        </div>

        <div style={{ padding: '1.35rem 1.35rem 1.5rem' }}>
          {postLoading ? (
            <div style={{ padding: '2.5rem 0', textAlign: 'center' }}>
              <LoadingSpinner />
            </div>
          ) : postError ? (
            <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem' }}>
              <AlertTriangle size={40} color="#dc2626" style={{ marginBottom: '0.75rem' }} />
              <h2 style={{ fontSize: '1.1rem', fontWeight: 900, margin: '0 0 0.5rem', color: '#09090b' }}>
                انتهت صلاحية الرابط
              </h2>
              <p style={{ fontSize: '0.88rem', color: '#52525b', lineHeight: 1.6, marginBottom: '1.25rem' }}>
                {postError}
              </p>
              <Link to="/" className="btn btn-primary" style={{ fontWeight: 800 }}>
                العودة إلى عاشر جوبز
              </Link>
            </div>
          ) : contactResult ? (
            /* Step 6 / Step 9 Result Screen — NEVER mentions pending / approval / review */
            <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  background: '#ecfdf5',
                  color: '#15803d',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '0.8rem'
                }}
              >
                <CheckCircle2 size={30} />
              </div>

              <h2 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#000', margin: '0 0 0.35rem' }}>
                {contactResult.whatsappUrl ? 'جاري تحويلك إلى واتساب الشركة' : 'بيانات التقديم جاهزة'}
              </h2>
              <p style={{ fontSize: '0.88rem', color: '#52525b', margin: '0 0 1.25rem' }}>
                الوظيفة: <strong style={{ color: '#000' }}>{contactResult.selectedJobTitle}</strong>
              </p>

              {/* WhatsApp Direct Button */}
              {contactResult.whatsappUrl && (
                <a
                  href={contactResult.whatsappUrl}
                  style={{
                    width: '100%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    padding: '0.85rem 1.2rem',
                    borderRadius: '12px',
                    background: '#16a34a',
                    color: '#ffffff',
                    fontSize: '0.96rem',
                    fontWeight: 900,
                    textDecoration: 'none',
                    marginBottom: contactResult.email ? '0.9rem' : 0,
                    boxShadow: '0 8px 20px rgba(22, 163, 74, 0.25)'
                  }}
                >
                  <MessageCircle size={20} />
                  فتح واتساب وإرسال رسالة التقديم
                </a>
              )}

              {/* Email Section (shown when email-only OR both) */}
              {contactResult.email && (
                <div
                  style={{
                    background: '#fafafa',
                    border: '1.5px solid #e4e4e7',
                    borderRadius: '14px',
                    padding: '1rem',
                    textAlign: 'right'
                  }}
                >
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#71717a', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Mail size={14} />
                    البريد الإلكتروني للتقديم:
                  </div>
                  <div
                    dir="ltr"
                    style={{
                      background: '#fff',
                      border: '1px solid #d4d4d8',
                      borderRadius: '9px',
                      padding: '0.65rem 0.85rem',
                      fontFamily: "'Inter', monospace",
                      fontSize: '0.92rem',
                      fontWeight: 700,
                      color: '#000',
                      wordBreak: 'break-all',
                      textAlign: 'center',
                      marginBottom: '0.75rem'
                    }}
                  >
                    {contactResult.email}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="btn btn-outline"
                      style={{ fontWeight: 800, fontSize: '0.86rem', borderRadius: '10px', justifyContent: 'center' }}
                    >
                      {emailCopied ? <Check size={15} /> : <Copy size={15} />}
                      {emailCopied ? 'تم النسخ ✓' : 'نسخ البريد'}
                    </button>
                    <a
                      href={contactResult.mailtoUrl}
                      className="btn btn-primary"
                      style={{ fontWeight: 800, fontSize: '0.86rem', borderRadius: '10px', textDecoration: 'none', justifyContent: 'center' }}
                    >
                      <Mail size={15} />
                      إرسال بريد مباشر
                    </a>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setContactResult(null)}
                className="btn btn-outline btn-sm"
                style={{ marginTop: '1.1rem', fontWeight: 700 }}
              >
                التقديم على وظيفة أخرى في نفس الإعلان
              </button>
            </div>
          ) : (
            /* Main Application Form */
            <form onSubmit={handleSubmit}>
              {/* 1. Phone Number Input */}
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                  <label className="form-label" style={{ margin: 0, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Phone size={15} />
                    رقم الموبايل *
                  </label>
                  {phoneLocked && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneLocked(false)
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#000',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        textDecoration: 'underline'
                      }}
                    >
                      <Edit3 size={12} />
                      تعديل الرقم
                    </button>
                  )}
                </div>

                <input
                  type="tel"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={11}
                  readOnly={phoneLocked}
                  value={phone}
                  onChange={handlePhoneChange}
                  placeholder="01012345678"
                  className="form-control"
                  style={{
                    fontSize: '1.08rem',
                    fontWeight: 800,
                    letterSpacing: '0.06em',
                    textAlign: 'center',
                    fontFamily: "'Inter', monospace",
                    background: phoneLocked ? '#f4f4f5' : '#ffffff',
                    borderColor: phoneState.checkedFor === phone && !phoneState.isValid
                      ? '#dc2626'
                      : phoneState.isValid && phoneState.checkedFor === phone
                      ? '#16a34a'
                      : '#d4d4d8'
                  }}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.3rem', fontSize: '0.74rem', color: '#71717a', fontWeight: 600 }}>
                  <span>{phone.length} / 11 رقم</span>
                  {checkingPhone && <span style={{ color: '#000' }}>جاري التحقق...</span>}
                  {!checkingPhone && phoneState.isValid && phoneState.checkedFor === phone && (
                    <span style={{ color: '#15803d', fontWeight: 800 }}>✓ رقم صحيح</span>
                  )}
                </div>

                {/* Prefix error hint */}
                {phonePrefixInvalid && (
                  <div style={{ marginTop: '0.45rem', padding: '0.6rem 0.75rem', borderRadius: '9px', background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '0.8rem', fontWeight: 700, lineHeight: 1.5 }}>
                    يجب أن يبدأ رقم الهاتف بـ 010 أو 011 أو 012 أو 015 ويتكون من 11 رقماً فقط.
                  </div>
                )}

                {/* Invalid / Suspicious Phone Alert with +201556454666 contact */}
                {phoneState.checkedFor === phone && !phoneState.isValid && phoneState.message && (
                  <div style={{ marginTop: '0.5rem', padding: '0.75rem 0.85rem', borderRadius: '10px', background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '0.82rem', lineHeight: 1.6, fontWeight: 600 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginBottom: '0.55rem' }}>
                      <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{phoneState.message}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <a
                        href={`https://wa.me/${SUPPORT_WA_DIGITS}?text=${encodeURIComponent(`أرغب في التحقق من رقم هاتفي وإضافته للأرقام المعتمدة: ${phone}`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-sm"
                        style={{ background: '#16a34a', color: '#fff', fontWeight: 800, textDecoration: 'none' }}
                      >
                        <MessageCircle size={13} />
                        تواصل واتساب {SUPPORT_PHONE}
                      </a>
                      <a
                        href={`tel:${SUPPORT_PHONE}`}
                        className="btn btn-sm btn-outline"
                        style={{ background: '#fff', color: '#991b1b', borderColor: '#fca5a5', fontWeight: 800, textDecoration: 'none' }}
                      >
                        <Phone size={13} />
                        اتصال
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. EXTRA FIELDS (shown ONLY between Phone and Job Title when valid phone is NOT in DB) */}
              {showNewUserFields && (
                <div
                  style={{
                    background: '#fafafa',
                    border: '1px solid #e4e4e7',
                    borderRadius: '14px',
                    padding: '1rem',
                    marginBottom: '1rem'
                  }}
                >
                  {/* Full Name */}
                  <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                    <label className="form-label" style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <User size={14} />
                      الاسم بالكامل *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="مثال: أحمد محمد علي"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>

                  {/* System Job Title (searchable dropdown) */}
                  <div className="form-group" style={{ marginBottom: '0.85rem', position: 'relative' }} ref={jobPickerRef}>
                    <label className="form-label" style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Briefcase size={14} />
                      مسماك الوظيفي (من النظام) *
                    </label>
                    <div
                      onClick={() => setJobDropdownOpen(true)}
                      style={{
                        border: '1px solid #d4d4d8',
                        borderRadius: '9px',
                        background: '#fff',
                        padding: '0.58rem 0.8rem',
                        fontSize: '0.9rem',
                        fontWeight: selectedSystemJobObj ? 700 : 500,
                        color: selectedSystemJobObj ? '#000' : '#71717a',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                    >
                      <span>
                        {selectedSystemJobObj
                          ? (selectedSystemJobObj.nameAr || selectedSystemJobObj.name)
                          : 'اختر مسماك الوظيفي...'}
                      </span>
                      <Search size={14} color="#71717a" />
                    </div>

                    {jobDropdownOpen && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          zIndex: 50,
                          marginTop: 4,
                          background: '#fff',
                          border: '1.5px solid #000',
                          borderRadius: '10px',
                          boxShadow: '0 14px 30px rgba(0,0,0,0.16)',
                          maxHeight: 230,
                          display: 'flex',
                          flexDirection: 'column',
                          overflow: 'hidden'
                        }}
                      >
                        <div style={{ padding: '0.45rem', borderBottom: '1px solid #e4e4e7' }}>
                          <input
                            type="text"
                            autoFocus
                            className="form-control"
                            style={{ margin: 0, padding: '0.4rem 0.65rem', fontSize: '0.84rem' }}
                            placeholder="ابحث عن المسمى الوظيفي..."
                            value={jobSearch}
                            onChange={(e) => setJobSearch(e.target.value)}
                          />
                        </div>
                        <div style={{ overflowY: 'auto', maxHeight: 175 }}>
                          {filteredSystemJobs.length === 0 ? (
                            <div style={{ padding: '0.9rem', textAlign: 'center', fontSize: '0.82rem', color: '#71717a' }}>
                              لا توجد نتائج مطابقة
                            </div>
                          ) : (
                            filteredSystemJobs.map(j => (
                              <button
                                key={j._id}
                                type="button"
                                onClick={() => {
                                  setSystemJobId(j._id)
                                  setJobDropdownOpen(false)
                                  setJobSearch('')
                                }}
                                style={{
                                  width: '100%',
                                  textAlign: 'right',
                                  padding: '0.55rem 0.75rem',
                                  border: 'none',
                                  borderBottom: '1px solid #f4f4f5',
                                  background: systemJobId === j._id ? '#000' : '#fff',
                                  color: systemJobId === j._id ? '#fff' : '#18181b',
                                  fontSize: '0.85rem',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                {j.nameAr || j.name}
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Career Level */}
                  <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                    <label className="form-label" style={{ fontWeight: 800 }}>مستوى الخبرة *</label>
                    <select
                      className="form-control"
                      value={careerLevel}
                      onChange={(e) => setCareerLevel(e.target.value)}
                      required
                    >
                      <option value="">اختر مستوى الخبرة...</option>
                      {CAREER_LEVELS.map(lvl => (
                        <option key={lvl} value={lvl}>{lvl}</option>
                      ))}
                    </select>
                  </div>

                  {/* Confirmation Checkbox */}
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.55rem', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 700, color: '#18181b', lineHeight: 1.5 }}>
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                      style={{ width: 18, height: 18, marginTop: 2, flexShrink: 0, accentColor: '#000' }}
                      required
                    />
                    <span>أقر بأن جميع البيانات المدخلة أعلاه صحيحة وتخصني شخصياً.</span>
                  </label>
                </div>
              )}

              {/* 3. Target Job Title from the WhatsApp Post */}
              <div className="form-group" style={{ marginBottom: '1.1rem' }}>
                <label className="form-label" style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Briefcase size={15} />
                  الوظيفة التي ترغب في التقديم عليها *
                </label>

                {post.jobTitles.length === 1 ? (
                  <div
                    style={{
                      padding: '0.75rem 0.9rem',
                      borderRadius: '10px',
                      background: '#000',
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: '0.94rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                  >
                    <span>{post.jobTitles[0]}</span>
                    <CheckCircle2 size={17} color="#4ade80" />
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {post.jobTitles.map((title) => {
                      const active = selectedJobTitle === title
                      return (
                        <button
                          key={title}
                          type="button"
                          onClick={() => setSelectedJobTitle(title)}
                          style={{
                            width: '100%',
                            padding: '0.7rem 0.9rem',
                            borderRadius: '10px',
                            border: active ? '2px solid #000' : '1px solid #d4d4d8',
                            background: active ? '#000' : '#fff',
                            color: active ? '#fff' : '#18181b',
                            fontWeight: 800,
                            fontSize: '0.9rem',
                            cursor: 'pointer',
                            textAlign: 'right',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                          }}
                        >
                          <span>{title}</span>
                          {active && <CheckCircle2 size={16} color="#4ade80" />}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {submitError && (
                <div style={{ marginBottom: '0.9rem', padding: '0.65rem 0.85rem', borderRadius: '9px', background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '0.82rem', fontWeight: 700 }}>
                  {submitError}
                </div>
              )}

              {/* Submit / Apply CTA */}
              <button
                type="submit"
                disabled={submitting || checkingPhone || !phoneState.isValid || !selectedJobTitle}
                className="btn btn-primary"
                style={{
                  width: '100%',
                  padding: '0.88rem 1.2rem',
                  fontSize: '0.98rem',
                  fontWeight: 900,
                  borderRadius: '12px',
                  justifyContent: 'center',
                  background: post.hasWhatsapp ? '#16a34a' : '#000000',
                  borderColor: post.hasWhatsapp ? '#16a34a' : '#000000',
                  opacity: (submitting || checkingPhone || !phoneState.isValid || !selectedJobTitle) ? 0.55 : 1
                }}
              >
                {post.hasWhatsapp ? <MessageCircle size={19} /> : <Mail size={19} />}
                {submitting
                  ? 'جاري التحويل...'
                  : post.hasWhatsapp
                  ? 'تقديم الآن عبر واتساب'
                  : 'عرض بيانات التقديم عبر البريد'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
