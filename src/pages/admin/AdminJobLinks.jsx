import React, { useState, useEffect, useCallback } from 'react'
import {
  Link2,
  Sparkles,
  Plus,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  AlertTriangle,
  HelpCircle,
  RefreshCw,
  Search,
  Edit,
  Save,
  X,
  Clock,
  CheckCircle2,
  FileText
} from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { jobPostLinkApi } from '../../api/jobPostLink.api'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import ConfirmModal from '../../components/modals/ConfirmModal'
import EmptyState from '../../components/ui/EmptyState'
import Pagination from '../../components/ui/Pagination'

function daysRemaining(expiresAt) {
  if (!expiresAt) return 0
  const diff = new Date(expiresAt).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

function waDigits(localOrNorm) {
  const digits = String(localOrNorm || '').replace(/\D/g, '')
  if (digits.startsWith('20') && digits.length === 12) return digits
  if (digits.startsWith('01') && digits.length === 11) return `2${digits}`
  return digits
}

function StatusPill({ status, isRtl }) {
  if (status === 'verified') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.74rem', fontWeight: 800, padding: '0.2rem 0.6rem', borderRadius: '999px', background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0' }}>
        <CheckCircle2 size={12} />
        {isRtl ? 'واتساب موثّق ويعمل' : 'Verified WhatsApp'}
      </span>
    )
  }
  if (status === 'not_working') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.74rem', fontWeight: 800, padding: '0.2rem 0.6rem', borderRadius: '999px', background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca' }}>
        <AlertTriangle size={12} />
        {isRtl ? 'غير صالح / لا يعمل' : 'Not Working / Invalid'}
      </span>
    )
  }
  if (status === 'unverified') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.74rem', fontWeight: 800, padding: '0.2rem 0.6rem', borderRadius: '999px', background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}>
        <HelpCircle size={12} />
        {isRtl ? 'يحتاج تحقق يدوي من واتساب' : 'Manual Check Needed'}
      </span>
    )
  }
  return null
}

export default function AdminJobLinks() {
  const { isRtl } = useLanguage()
  const { showToast } = useToast()

  const [activeTab, setActiveTab] = useState('create') // 'create' | 'links' | 'valid_numbers'

  // --- CREATE / EXTRACT STATE ---
  const [rawText, setRawText] = useState('')
  const [extracting, setExtracting] = useState(false)
  const [extracted, setExtracted] = useState(null)
  const [newTitleInput, setNewTitleInput] = useState('')
  const [creating, setCreating] = useState(false)
  const [createdResult, setCreatedResult] = useState(null)
  const [copiedKey, setCopiedKey] = useState('')

  // --- ACTIVE LINKS STATE ---
  const [links, setLinks] = useState([])
  const [loadingLinks, setLoadingLinks] = useState(false)
  const [linksSearch, setLinksSearch] = useState('')
  const [linksPage, setLinksPage] = useState(1)
  const [linksTotalPages, setLinksTotalPages] = useState(1)
  const [linksTotal, setLinksTotal] = useState(0)
  const [editingLink, setEditingLink] = useState(null)
  const [editTitleInput, setEditTitleInput] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  // --- VALID NUMBERS WHITELIST STATE ---
  const [validNumbers, setValidNumbers] = useState([])
  const [loadingValid, setLoadingValid] = useState(false)
  const [validSearch, setValidSearch] = useState('')
  const [addPhone, setAddPhone] = useState('')
  const [addNotes, setAddNotes] = useState('')
  const [addingValid, setAddingValid] = useState(false)

  const [confirmModal, setConfirmModal] = useState({ open: false, title: '', message: '', action: null })

  const copyText = (text, key, successMsg) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(key)
      showToast(successMsg || (isRtl ? 'تم النسخ بنجاح' : 'Copied'), 'success')
      setTimeout(() => setCopiedKey(prev => (prev === key ? '' : prev)), 1800)
    }).catch(() => {
      showToast(isRtl ? 'تعذر النسخ التلقائي' : 'Copy failed', 'error')
    })
  }

  const fetchLinks = useCallback((targetPage = 1) => {
    setLoadingLinks(true)
    jobPostLinkApi.list({ search: linksSearch, page: targetPage, limit: 25 })
      .then(res => {
        setLinks(res.data?.data || [])
        setLinksTotal(res.data?.pagination?.total || 0)
        setLinksTotalPages(res.data?.pagination?.totalPages || res.data?.pagination?.pages || 1)
        setLinksPage(targetPage)
      })
      .catch(err => showToast(err.response?.data?.message || (isRtl ? 'فشل تحميل الروابط' : 'Failed to load links'), 'error'))
      .finally(() => setLoadingLinks(false))
  }, [linksSearch, isRtl, showToast])

  const fetchValidNumbers = useCallback(() => {
    setLoadingValid(true)
    jobPostLinkApi.listValidNumbers({ search: validSearch })
      .then(res => setValidNumbers(res.data?.data || []))
      .catch(err => showToast(err.response?.data?.message || (isRtl ? 'فشل تحميل الأرقام المعتمدة' : 'Failed to load valid numbers'), 'error'))
      .finally(() => setLoadingValid(false))
  }, [validSearch, isRtl, showToast])

  useEffect(() => {
    if (activeTab === 'links') fetchLinks(1)
  }, [activeTab, fetchLinks])

  useEffect(() => {
    if (activeTab === 'valid_numbers') fetchValidNumbers()
  }, [activeTab, fetchValidNumbers])

  const handleExtract = async () => {
    if (!rawText.trim() || rawText.trim().length < 5) {
      showToast(isRtl ? 'يرجى لصق نص إعلان الوظيفة أولاً' : 'Please paste job post text first', 'warning')
      return
    }
    try {
      setExtracting(true)
      setCreatedResult(null)
      const res = await jobPostLinkApi.extract(rawText)
      setExtracted(res.data?.data || null)
      showToast(isRtl ? 'تم استخراج البيانات — راجعها ثم أنشئ الرابط' : 'Data extracted — review and generate link', 'success')
    } catch (err) {
      showToast(err.response?.data?.message || (isRtl ? 'فشل استخراج البيانات' : 'Extraction failed'), 'error')
    } finally {
      setExtracting(false)
    }
  }

  const handleAddExtractedTitle = () => {
    const t = newTitleInput.trim()
    if (!t || !extracted) return
    if (extracted.jobTitles.includes(t)) {
      setNewTitleInput('')
      return
    }
    setExtracted(prev => ({ ...prev, jobTitles: [...prev.jobTitles, t] }))
    setNewTitleInput('')
  }

  const handleRemoveExtractedTitle = (idx) => {
    setExtracted(prev => ({
      ...prev,
      jobTitles: prev.jobTitles.filter((_, i) => i !== idx)
    }))
  }

  const handleCreateLink = async () => {
    if (!extracted) return
    if (!extracted.jobTitles || extracted.jobTitles.length === 0) {
      showToast(isRtl ? 'أضف مسمى وظيفي واحد على الأقل' : 'Add at least one job title', 'warning')
      return
    }
    if (!extracted.whatsappNumber?.trim() && !extracted.email?.trim()) {
      showToast(isRtl ? 'أضف رقم واتساب أو بريد إلكتروني للتواصل' : 'Add WhatsApp number or email', 'warning')
      return
    }
    try {
      setCreating(true)
      const res = await jobPostLinkApi.create({
        originalText: rawText,
        jobTitles: extracted.jobTitles,
        whatsappNumber: extracted.whatsappNumber || '',
        whatsappCheckStatus: extracted.whatsappCheckStatus || 'none',
        whatsappCheckNote: extracted.whatsappCheckNote || '',
        email: extracted.email || ''
      })
      setCreatedResult(res.data?.data)
      showToast(isRtl ? 'تم إنشاء الرابط الذكي بنجاح (صالح لمدة 30 يوماً)' : 'Smart link created (valid 30 days)', 'success')
    } catch (err) {
      showToast(err.response?.data?.message || (isRtl ? 'فشل إنشاء الرابط' : 'Failed to create link'), 'error')
    } finally {
      setCreating(false)
    }
  }

  const handleResetCreate = () => {
    setRawText('')
    setExtracted(null)
    setCreatedResult(null)
    setNewTitleInput('')
  }

  const handleDeleteLink = (item) => {
    setConfirmModal({
      open: true,
      title: isRtl ? 'حذف رابط الوظيفة' : 'Delete Job Link',
      message: isRtl ? `هل أنت متأكد من حذف الرابط "/apply/${item.slug}"؟ لن يتمكن المتقدمون من فتحه بعد الآن.` : `Delete link "/apply/${item.slug}"?`,
      confirmText: isRtl ? 'حذف' : 'Delete',
      danger: true,
      action: async () => {
        try {
          await jobPostLinkApi.remove(item._id)
          showToast(isRtl ? 'تم حذف الرابط' : 'Link deleted', 'success')
          fetchLinks()
        } catch (err) {
          showToast(err.response?.data?.message || 'Delete failed', 'error')
        }
      }
    })
  }

  const handleSaveEditLink = async () => {
    if (!editingLink) return
    try {
      setSavingEdit(true)
      await jobPostLinkApi.update(editingLink._id, {
        jobTitles: editingLink.jobTitles,
        whatsappNumber: editingLink.whatsappNumber || '',
        whatsappCheckStatus: editingLink.whatsappCheckStatus || 'none',
        email: editingLink.email || ''
      })
      showToast(isRtl ? 'تم تحديث بيانات الرابط' : 'Link updated', 'success')
      setEditingLink(null)
      fetchLinks()
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleAddValidNumber = async (e) => {
    e.preventDefault()
    if (!addPhone.trim()) return
    try {
      setAddingValid(true)
      await jobPostLinkApi.addValidNumber({ phone: addPhone, notes: addNotes })
      setAddPhone('')
      setAddNotes('')
      showToast(isRtl ? 'تمت إضافة الرقم إلى قائمة الأرقام المعتمدة' : 'Number added to whitelist', 'success')
      fetchValidNumbers()
    } catch (err) {
      showToast(err.response?.data?.message || (isRtl ? 'فشل إضافة الرقم' : 'Failed to add number'), 'error')
    } finally {
      setAddingValid(false)
    }
  }

  const handleDeleteValidNumber = (item) => {
    setConfirmModal({
      open: true,
      title: isRtl ? 'إزالة الرقم من المعتمدة' : 'Remove Whitelisted Number',
      message: isRtl ? `هل تريد إزالة الرقم ${item.phone} من قائمة الأرقام المعتمدة؟` : `Remove ${item.phone}?`,
      confirmText: isRtl ? 'إزالة' : 'Remove',
      danger: true,
      action: async () => {
        try {
          await jobPostLinkApi.deleteValidNumber(item._id)
          showToast(isRtl ? 'تمت الإزالة' : 'Removed', 'success')
          fetchValidNumbers()
        } catch (err) {
          showToast(err.response?.data?.message || 'Failed', 'error')
        }
      }
    })
  }

  return (
    <div style={{ background: 'var(--bg-page)', minHeight: '85vh' }}>
      <div className="admin-page-shell">
        {/* Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <h1 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.65rem)', fontWeight: 900, color: '#000', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.55rem', margin: 0 }}>
              <Link2 size={24} strokeWidth={2.4} />
              {isRtl ? 'روابط التقديم الذكية (جروبات واتساب)' : 'Smart WhatsApp Job Links'}
            </h1>
            <p style={{ color: '#71717a', fontSize: '0.88rem', marginTop: '0.3rem', marginBottom: 0 }}>
              {isRtl
                ? 'الصق نص إعلان الشركة لاستخراج الوظائف وبيانات التواصل وإنشاء رابط تقديم ذكي صالح لمدة 30 يوماً (يُحذف تلقائياً بعد شهر).'
                : 'Paste a job post to extract titles & contact details and generate a smart 30-day application link.'}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem', borderBottom: '1.5px solid #e4e4e7', paddingBottom: '0.65rem' }}>
          {[
            { id: 'create', icon: Sparkles, label: isRtl ? 'إنشاء رابط ذكي' : 'Create Smart Link' },
            { id: 'links', icon: Link2, label: isRtl ? 'الروابط النشطة' : 'Active Links' },
            { id: 'valid_numbers', icon: ShieldCheck, label: isRtl ? 'الأرقام المعتمدة' : 'Valid Numbers' }
          ].map(tab => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`btn ${active ? 'btn-primary' : 'btn-outline'}`}
                style={{ fontWeight: 800, fontSize: '0.86rem', borderRadius: '10px' }}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* ============================================================
            TAB 1: CREATE / EXTRACT
            ============================================================ */}
        {activeTab === 'create' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '1.25rem' }}>
            {/* Step 1: Paste Post */}
            <div className="card card-responsive">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
                <div style={{ fontWeight: 900, fontSize: '1rem', color: '#000', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <FileText size={18} />
                  {isRtl ? '1. الصق نص إعلان الوظيفة (أو النص المستخرج من الصورة عبر ChatGPT)' : '1. Paste Job Post Text'}
                </div>
                {(rawText || extracted || createdResult) && (
                  <button type="button" onClick={handleResetCreate} className="btn btn-outline btn-sm" style={{ fontWeight: 700 }}>
                    {isRtl ? 'إعلان جديد' : 'Clear / New Post'}
                  </button>
                )}
              </div>

              <textarea
                className="form-control"
                rows={7}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={isRtl
                  ? 'مثال:\nمطلوب للعمل فوراً في العاشر من رمضان:\n• مهندس إنتاج\n• فني كهرباء\n• محاسب\nللتواصل واتساب: 01012345678\nأو إرسال السيرة الذاتية على: hr@company.com'
                  : 'Paste WhatsApp job post text here...'}
                style={{ fontSize: '0.92rem', lineHeight: 1.65, resize: 'vertical' }}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.9rem' }}>
                <button
                  type="button"
                  onClick={handleExtract}
                  disabled={extracting}
                  className="btn btn-primary"
                  style={{ fontWeight: 800, padding: '0.68rem 1.4rem', borderRadius: '10px' }}
                >
                  <Sparkles size={16} className={extracting ? 'spin' : ''} />
                  {extracting
                    ? (isRtl ? 'جاري الاستخراج والفحص...' : 'Extracting...')
                    : (isRtl ? 'استخراج البيانات وفحص الرقم' : 'Extract Info & Check Number')}
                </button>
              </div>
            </div>

            {/* Step 2: Review & Edit Extracted Info */}
            {extracted && !createdResult && (
              <div className="card card-responsive" style={{ border: '1.5px solid #000' }}>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 900, color: '#000', marginTop: 0, marginBottom: '1.1rem' }}>
                  {isRtl ? '2. راجع البيانات المستخرجة وعدّلها قبل إنشاء الرابط' : '2. Review & Edit Extracted Info'}
                </h2>

                {/* Extracted Job Titles */}
                <div style={{ marginBottom: '1.25rem' }}>
                  <label className="form-label" style={{ fontWeight: 800 }}>
                    {isRtl ? `المسميات الوظيفية المستخرجة (${extracted.jobTitles.length})` : `Extracted Job Titles (${extracted.jobTitles.length})`}
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.65rem' }}>
                    {extracted.jobTitles.length === 0 ? (
                      <span style={{ fontSize: '0.82rem', color: '#dc2626', fontWeight: 700 }}>
                        {isRtl ? 'لم يتم اكتشاف مسمى وظيفي تلقائياً — أضفه يدوياً أدناه.' : 'No job title detected — add one manually below.'}
                      </span>
                    ) : (
                      extracted.jobTitles.map((title, idx) => (
                        <span
                          key={`${title}-${idx}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            padding: '0.35rem 0.7rem',
                            borderRadius: '999px',
                            background: '#000',
                            color: '#fff',
                            fontSize: '0.82rem',
                            fontWeight: 700
                          }}
                        >
                          <span>{title}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveExtractedTitle(idx)}
                            style={{ background: 'none', border: 'none', color: '#d4d4d8', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                            title={isRtl ? 'حذف' : 'Remove'}
                          >
                            <X size={13} />
                          </button>
                        </span>
                      ))
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      className="form-control"
                      style={{ flex: '1 1 220px', margin: 0 }}
                      placeholder={isRtl ? 'أضف مسمى وظيفي يدوياً واضغط إضافة...' : 'Add job title manually...'}
                      value={newTitleInput}
                      onChange={(e) => setNewTitleInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddExtractedTitle()
                        }
                      }}
                    />
                    <button type="button" onClick={handleAddExtractedTitle} className="btn btn-outline" style={{ fontWeight: 700 }}>
                      <Plus size={16} />
                      {isRtl ? 'إضافة' : 'Add'}
                    </button>
                  </div>
                </div>

                {/* Contact Info Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                  {/* WhatsApp */}
                  <div style={{ padding: '0.95rem', borderRadius: '12px', background: '#fafafa', border: '1px solid #e4e4e7' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.55rem', flexWrap: 'wrap' }}>
                      <label className="form-label" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 5, fontWeight: 800 }}>
                        <MessageCircle size={15} color="#15803d" />
                        {isRtl ? 'رقم واتساب الشركة' : 'Company WhatsApp'}
                      </label>
                      <StatusPill status={extracted.whatsappCheckStatus} isRtl={isRtl} />
                    </div>
                    <input
                      type="text"
                      dir="ltr"
                      className="form-control"
                      placeholder="010XXXXXXXX"
                      value={extracted.whatsappNumber || ''}
                      onChange={(e) => setExtracted(prev => ({
                        ...prev,
                        whatsappNumber: e.target.value,
                        whatsappCheckStatus: e.target.value.trim() ? 'unverified' : 'none'
                      }))}
                    />
                    {extracted.whatsappCarrier && (
                      <div style={{ fontSize: '0.75rem', color: '#52525b', marginTop: '0.35rem', fontWeight: 600 }}>
                        {isRtl ? `الشبكة: ${extracted.whatsappCarrier}` : `Carrier: ${extracted.whatsappCarrier}`}
                      </div>
                    )}
                    {extracted.whatsappCheckNote && (
                      <div style={{ fontSize: '0.75rem', color: '#71717a', marginTop: '0.2rem' }}>
                        {extracted.whatsappCheckNote}
                      </div>
                    )}

                    {extracted.whatsappNumber && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.7rem' }}>
                        <a
                          href={`https://wa.me/${waDigits(extracted.whatsappNumber)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-sm"
                          style={{ background: '#dcfce7', color: '#166534', border: '1px solid #86efac', fontWeight: 800, textDecoration: 'none' }}
                        >
                          <ExternalLink size={13} />
                          {isRtl ? 'تحقق من واتساب' : 'Check on WA'}
                        </a>
                        <button
                          type="button"
                          onClick={() => setExtracted(prev => ({ ...prev, whatsappCheckStatus: 'verified', whatsappCheckNote: isRtl ? 'تم التحقق يدوياً من المدير' : 'Manually verified' }))}
                          className="btn btn-sm btn-outline"
                          style={{ fontWeight: 700, borderColor: '#16a34a', color: '#15803d', background: '#fff' }}
                        >
                          <Check size={13} />
                          {isRtl ? 'يعمل ✓' : 'Working'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setExtracted(prev => ({ ...prev, whatsappCheckStatus: 'not_working', whatsappCheckNote: isRtl ? 'تم تحديده كغير عامل يدوياً' : 'Marked not working' }))}
                          className="btn btn-sm btn-outline"
                          style={{ fontWeight: 700, borderColor: '#dc2626', color: '#b91c1c', background: '#fff' }}
                        >
                          <X size={13} />
                          {isRtl ? 'لا يعمل' : 'Not Working'}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Email */}
                  <div style={{ padding: '0.95rem', borderRadius: '12px', background: '#fafafa', border: '1px solid #e4e4e7' }}>
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 800 }}>
                      <Mail size={15} />
                      {isRtl ? 'البريد الإلكتروني (اختياري أو بديل)' : 'Email Address'}
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      className="form-control"
                      placeholder="hr@company.com"
                      value={extracted.email || ''}
                      onChange={(e) => setExtracted(prev => ({ ...prev, email: e.target.value }))}
                    />
                    <div style={{ fontSize: '0.75rem', color: '#71717a', marginTop: '0.4rem' }}>
                      {isRtl
                        ? 'في حالة عدم وجود واتساب، سيظهر للمتقدم زر نسخ البريد + زر فتح البريد بعنوان الوظيفة تلقائياً.'
                        : 'If no WhatsApp is present, candidates see Copy + Direct Mailto buttons.'}
                    </div>
                  </div>
                </div>

                {/* Multiple phones notice */}
                {extracted.allPhones?.length > 1 && (
                  <div style={{ marginBottom: '1rem', padding: '0.65rem 0.85rem', borderRadius: '10px', background: '#eff6ff', border: '1px solid #bfdbfe', fontSize: '0.8rem', color: '#1e40af', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
                    <strong style={{ marginInlineEnd: 4 }}>{isRtl ? 'أرقام أخرى في الإعلان:' : 'Other numbers found:'}</strong>
                    {extracted.allPhones.map((p) => (
                      <button
                        key={p.normalized}
                        type="button"
                        onClick={() => setExtracted(prev => ({ ...prev, whatsappNumber: p.local, whatsappCarrier: p.carrier, whatsappCheckStatus: 'unverified' }))}
                        style={{
                          padding: '0.18rem 0.55rem',
                          borderRadius: '6px',
                          border: extracted.whatsappNumber === p.local ? '1.5px solid #1e40af' : '1px solid #93c5fd',
                          background: extracted.whatsappNumber === p.local ? '#1e40af' : '#fff',
                          color: extracted.whatsappNumber === p.local ? '#fff' : '#1e40af',
                          fontWeight: 700,
                          cursor: 'pointer',
                          direction: 'ltr'
                        }}
                      >
                        {p.local}
                      </button>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e4e4e7' }}>
                  <span style={{ fontSize: '0.8rem', color: '#71717a', display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                    <Clock size={14} />
                    {isRtl ? 'تُحفظ البيانات لمدة 30 يوماً ثم تُحذف تلقائياً من السيرفر.' : 'Stored for 30 days then auto-deleted.'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCreateLink}
                    disabled={creating}
                    className="btn btn-primary"
                    style={{ fontWeight: 900, padding: '0.7rem 1.5rem', borderRadius: '10px' }}
                  >
                    <Link2 size={17} />
                    {creating
                      ? (isRtl ? 'جاري إنشاء الرابط...' : 'Generating...')
                      : (isRtl ? 'إنشاء رابط التقديم الذكي' : 'Generate Smart Apply Link')}
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Generated Link Ready! */}
            {createdResult && (
              <div className="card card-responsive" style={{ background: '#09090b', color: '#ffffff', border: 'none' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.85rem' }}>
                  <CheckCircle2 size={22} color="#4ade80" />
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 900, margin: 0 }}>
                    {isRtl ? 'تم إنشاء رابط التقديم الذكي بنجاح!' : 'Smart Apply Link Ready!'}
                  </h2>
                </div>

                {/* Direct URL Box */}
                <div style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.18)', borderRadius: '10px', padding: '0.75rem 0.9rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem', marginBottom: '1rem' }}>
                  <span dir="ltr" style={{ fontFamily: "'Inter', monospace", fontSize: '0.92rem', fontWeight: 700, wordBreak: 'break-all' }}>
                    {createdResult.applyUrl}
                  </span>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      onClick={() => copyText(createdResult.applyUrl, 'new-url', isRtl ? 'تم نسخ الرابط' : 'Link copied')}
                      className="btn btn-sm"
                      style={{ background: '#fff', color: '#000', fontWeight: 800 }}
                    >
                      {copiedKey === 'new-url' ? <Check size={14} /> : <Copy size={14} />}
                      {isRtl ? 'نسخ الرابط' : 'Copy Link'}
                    </button>
                    <a
                      href={createdResult.applyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sm"
                      style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)', fontWeight: 700, textDecoration: 'none' }}
                    >
                      <ExternalLink size={14} />
                      {isRtl ? 'معاينة' : 'Preview'}
                    </a>
                  </div>
                </div>

                {/* Ready-to-forward Post Preview */}
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#a1a1aa', marginBottom: '0.4rem' }}>
                    {isRtl ? 'النص الجاهز للنشر في الجروبات (تم استبدال بيانات التواصل بالرابط تلقائياً):' : 'Ready-to-forward post (contact info replaced with link):'}
                  </div>
                  <pre style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '10px',
                    padding: '0.85rem',
                    fontSize: '0.85rem',
                    lineHeight: 1.65,
                    whiteSpace: 'pre-wrap',
                    fontFamily: 'inherit',
                    margin: 0,
                    color: '#f4f4f5'
                  }}>
                    {createdResult.formattedPost}
                  </pre>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                  <button
                    type="button"
                    onClick={() => copyText(createdResult.formattedPost, 'new-post', isRtl ? 'تم نسخ المنشور الجاهز بالكامل!' : 'Formatted post copied')}
                    className="btn"
                    style={{ background: '#4ade80', color: '#052e16', fontWeight: 900, borderRadius: '10px' }}
                  >
                    {copiedKey === 'new-post' ? <Check size={16} /> : <Copy size={16} />}
                    {isRtl ? 'نسخ المنشور الجاهز للنشر في الجروبات' : 'Copy Full Formatted Post'}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetCreate}
                    className="btn"
                    style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)', fontWeight: 700, borderRadius: '10px' }}
                  >
                    {isRtl ? 'إنشاء رابط لإعلان آخر' : 'Create Another'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 2: ACTIVE LINKS
            ============================================================ */}
        {activeTab === 'links' && (
          <div>
            <div className="card" style={{ padding: '0.85rem 1rem', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 420 }}>
                <Search size={16} style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [isRtl ? 'right' : 'left']: '0.75rem', color: '#71717a', pointerEvents: 'none' }} />
                <input
                  type="text"
                  className="form-control"
                  style={{ [isRtl ? 'paddingRight' : 'paddingLeft']: '2.25rem', margin: 0 }}
                  placeholder={isRtl ? 'بحث بالمسمى، الهاتف، الإيميل، أو كود الرابط...' : 'Search by job title, phone, email, or slug...'}
                  value={linksSearch}
                  onChange={(e) => setLinksSearch(e.target.value)}
                />
              </div>
              <button type="button" onClick={() => fetchLinks(linksPage)} className="btn btn-outline btn-sm" style={{ fontWeight: 700 }}>
                <RefreshCw size={14} className={loadingLinks ? 'spin' : ''} />
                {isRtl ? 'تحديث' : 'Refresh'}
              </button>
            </div>

            {loadingLinks ? (
              <div className="card" style={{ padding: '3rem' }}><LoadingSpinner /></div>
            ) : links.length === 0 ? (
              <div className="card">
                <EmptyState
                  icon={Link2}
                  title={isRtl ? 'لا توجد روابط نشطة حالياً' : 'No active links'}
                  description={isRtl ? 'ابدأ من تبويب "إنشاء رابط ذكي" لإضافة أول إعلان.' : 'Create your first smart link in the Create tab.'}
                />
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                {links.map((item) => {
                  const daysLeft = daysRemaining(item.expiresAt)
                  return (
                    <div key={item._id} className="card" style={{ padding: '1rem 1.2rem' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.9rem' }}>
                        <div style={{ flex: '1 1 320px', minWidth: 0 }}>
                          {/* Titles */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.55rem' }}>
                            {item.jobTitles.map((t, i) => (
                              <span key={i} style={{ padding: '0.24rem 0.65rem', borderRadius: '999px', background: '#000', color: '#fff', fontSize: '0.78rem', fontWeight: 800 }}>
                                {t}
                              </span>
                            ))}
                          </div>

                          {/* Contact & Meta */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.7rem', fontSize: '0.8rem', color: '#52525b', fontWeight: 600 }}>
                            {item.whatsappNumber && (
                              <span dir="ltr" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#166534' }}>
                                <MessageCircle size={13} />
                                {item.whatsappNumber}
                              </span>
                            )}
                            {item.email && (
                              <span dir="ltr" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <Mail size={13} />
                                {item.email}
                              </span>
                            )}
                            <StatusPill status={item.whatsappCheckStatus} isRtl={isRtl} />
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: daysLeft <= 5 ? '#dc2626' : '#71717a' }}>
                              <Clock size={13} />
                              {isRtl ? `متبقي ${daysLeft} يوم` : `${daysLeft}d left`}
                            </span>
                            <span>{isRtl ? `زيارات: ${item.clicksCount || 0}` : `Clicks: ${item.clicksCount || 0}`}</span>
                            <span>{isRtl ? `تقديمات: ${item.applicationsCount || 0}` : `Applies: ${item.applicationsCount || 0}`}</span>
                          </div>

                          <div dir="ltr" style={{ fontSize: '0.76rem', color: '#71717a', fontFamily: "'Inter', monospace", marginTop: '0.45rem', wordBreak: 'break-all' }}>
                            {item.applyUrl}
                          </div>
                        </div>

                        {/* Actions */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                          <button
                            type="button"
                            onClick={() => copyText(item.applyUrl, `url-${item._id}`, isRtl ? 'تم نسخ الرابط' : 'Link copied')}
                            className="btn btn-sm btn-primary"
                            style={{ fontWeight: 800 }}
                          >
                            {copiedKey === `url-${item._id}` ? <Check size={13} /> : <Copy size={13} />}
                            {isRtl ? 'الرابط' : 'Link'}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyText(item.formattedPost, `post-${item._id}`, isRtl ? 'تم نسخ المنشور الجاهز' : 'Post copied')}
                            className="btn btn-sm btn-outline"
                            style={{ fontWeight: 700 }}
                          >
                            {copiedKey === `post-${item._id}` ? <Check size={13} /> : <FileText size={13} />}
                            {isRtl ? 'المنشور' : 'Post'}
                          </button>
                          <a
                            href={item.applyUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-sm btn-outline"
                            title={isRtl ? 'فتح الرابط' : 'Open'}
                          >
                            <ExternalLink size={13} />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLink({
                                _id: item._id,
                                jobTitles: [...item.jobTitles],
                                whatsappNumber: item.whatsappNumber || '',
                                whatsappCheckStatus: item.whatsappCheckStatus || 'none',
                                email: item.email || ''
                              })
                              setEditTitleInput('')
                            }}
                            className="btn btn-sm btn-outline"
                            title={isRtl ? 'تعديل' : 'Edit'}
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLink(item)}
                            className="btn btn-sm"
                            style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}
                            title={isRtl ? 'حذف' : 'Delete'}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
                {linksTotalPages > 1 && (
                  <div className="card" style={{ padding: '0.5rem 1rem' }}>
                    <Pagination
                      currentPage={linksPage}
                      totalPages={linksTotalPages}
                      total={linksTotal}
                      onPageChange={(p) => fetchLinks(p)}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 3: VALID NUMBERS WHITELIST
            ============================================================ */}
        {activeTab === 'valid_numbers' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '1.25rem' }}>
            {/* Add Valid Number Card */}
            <div className="card card-responsive">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <ShieldCheck size={19} color="#15803d" />
                <h2 style={{ fontSize: '1.05rem', fontWeight: 900, margin: 0 }}>
                  {isRtl ? 'إضافة رقم هاتف معتمد يدوياً' : 'Whitelist a Validated Phone Number'}
                </h2>
              </div>
              <p style={{ fontSize: '0.84rem', color: '#71717a', marginTop: 0, marginBottom: '1rem' }}>
                {isRtl
                  ? 'إذا تواصل أحد المتقدمين على +201556454666 لأن النظام رفض رقمه، أضف رقمه هنا ليُقبل تلقائياً في جميع روابط التقديم.'
                  : 'Numbers added here bypass the suspicious-pattern check on all public quick-apply links.'}
              </p>

              <form onSubmit={handleAddValidNumber} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '0.75rem', alignItems: 'end' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">{isRtl ? 'رقم الموبايل (11 رقم) *' : 'Mobile Number (11 digits) *'}</label>
                  <input
                    type="text"
                    dir="ltr"
                    className="form-control"
                    placeholder="010XXXXXXXX"
                    value={addPhone}
                    onChange={(e) => setAddPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">{isRtl ? 'ملاحظات (اختياري)' : 'Notes (optional)'}</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder={isRtl ? 'مثال: تم التحقق عبر واتساب' : 'e.g. Verified via WhatsApp'}
                    value={addNotes}
                    onChange={(e) => setAddNotes(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={addingValid} className="btn btn-primary" style={{ fontWeight: 800, height: 42 }}>
                  <Plus size={16} />
                  {addingValid ? (isRtl ? 'جاري الإضافة...' : 'Adding...') : (isRtl ? 'إضافة للقائمة المعتمدة' : 'Add to Valid List')}
                </button>
              </form>
            </div>

            {/* List */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '0.85rem 1rem', borderBottom: '1px solid #e4e4e7', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
                <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 360 }}>
                  <Search size={15} style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [isRtl ? 'right' : 'left']: '0.7rem', color: '#71717a', pointerEvents: 'none' }} />
                  <input
                    type="text"
                    className="form-control"
                    style={{ [isRtl ? 'paddingRight' : 'paddingLeft']: '2.1rem', margin: 0 }}
                    placeholder={isRtl ? 'بحث في الأرقام المعتمدة...' : 'Search valid numbers...'}
                    value={validSearch}
                    onChange={(e) => setValidSearch(e.target.value)}
                  />
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#52525b' }}>
                  {isRtl ? `الإجمالي: ${validNumbers.length}` : `Total: ${validNumbers.length}`}
                </span>
              </div>

              {loadingValid ? (
                <div style={{ padding: '2.5rem' }}><LoadingSpinner /></div>
              ) : validNumbers.length === 0 ? (
                <EmptyState
                  icon={Phone}
                  title={isRtl ? 'لا توجد أرقام معتمدة مضافة بعد' : 'No whitelisted numbers yet'}
                  description={isRtl ? 'أضف الأرقام التي تم التحقق منها يدوياً عبر النموذج أعلاه.' : 'Use the form above to add validated numbers.'}
                />
              ) : (
                <div className="table-responsive">
                  <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: isRtl ? 'right' : 'left', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ background: '#fafafa', borderBottom: '1px solid #e4e4e7' }}>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 800 }}>{isRtl ? 'رقم الهاتف' : 'Phone'}</th>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 800 }}>{isRtl ? 'ملاحظات' : 'Notes'}</th>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 800 }}>{isRtl ? 'تاريخ الإضافة' : 'Added'}</th>
                        <th style={{ padding: '0.75rem 1rem', fontWeight: 800, textAlign: 'center' }}>{isRtl ? 'إجراء' : 'Action'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {validNumbers.map(vn => (
                        <tr key={vn._id} style={{ borderBottom: '1px solid #f4f4f5' }}>
                          <td style={{ padding: '0.75rem 1rem', fontWeight: 800, fontFamily: "'Inter', monospace" }} dir="ltr">
                            {vn.phone}
                          </td>
                          <td style={{ padding: '0.75rem 1rem', color: '#52525b' }}>{vn.notes || '—'}</td>
                          <td style={{ padding: '0.75rem 1rem', color: '#71717a', fontSize: '0.8rem' }}>
                            {new Date(vn.createdAt).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US')}
                          </td>
                          <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleDeleteValidNumber(vn)}
                              className="btn btn-sm"
                              style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Edit Link Modal */}
      {editingLink && (
        <div
          onClick={() => setEditingLink(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <div onClick={(e) => e.stopPropagation()} className="card card-responsive" style={{ width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontWeight: 900, fontSize: '1.1rem' }}>
                {isRtl ? 'تعديل بيانات الرابط' : 'Edit Job Link'}
              </h3>
              <button type="button" onClick={() => setEditingLink(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div className="form-group">
              <label className="form-label">{isRtl ? 'المسميات الوظيفية' : 'Job Titles'}</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.5rem' }}>
                {editingLink.jobTitles.map((t, i) => (
                  <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '0.28rem 0.65rem', borderRadius: '999px', background: '#000', color: '#fff', fontSize: '0.8rem', fontWeight: 700 }}>
                    {t}
                    <button
                      type="button"
                      onClick={() => setEditingLink(prev => ({ ...prev, jobTitles: prev.jobTitles.filter((_, idx) => idx !== i) }))}
                      style={{ background: 'none', border: 'none', color: '#d4d4d8', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <input
                  type="text"
                  className="form-control"
                  style={{ margin: 0 }}
                  placeholder={isRtl ? 'أضف مسمى جديد...' : 'Add title...'}
                  value={editTitleInput}
                  onChange={(e) => setEditTitleInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    const t = editTitleInput.trim()
                    if (!t) return
                    setEditingLink(prev => ({ ...prev, jobTitles: [...prev.jobTitles, t] }))
                    setEditTitleInput('')
                  }}
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">{isRtl ? 'رقم الواتساب' : 'WhatsApp Number'}</label>
              <input
                type="text"
                dir="ltr"
                className="form-control"
                value={editingLink.whatsappNumber}
                onChange={(e) => setEditingLink(prev => ({ ...prev, whatsappNumber: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">{isRtl ? 'حالة تحقق واتساب' : 'WhatsApp Status'}</label>
              <select
                className="form-control"
                value={editingLink.whatsappCheckStatus}
                onChange={(e) => setEditingLink(prev => ({ ...prev, whatsappCheckStatus: e.target.value }))}
              >
                <option value="none">{isRtl ? 'بدون واتساب' : 'None'}</option>
                <option value="unverified">{isRtl ? 'غير متحقق يدوياً' : 'Unverified'}</option>
                <option value="verified">{isRtl ? 'يعمل وموثق ✓' : 'Verified Working'}</option>
                <option value="not_working">{isRtl ? 'لا يعمل' : 'Not Working'}</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">{isRtl ? 'البريد الإلكتروني' : 'Email'}</label>
              <input
                type="email"
                dir="ltr"
                className="form-control"
                value={editingLink.email}
                onChange={(e) => setEditingLink(prev => ({ ...prev, email: e.target.value }))}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button type="button" onClick={() => setEditingLink(null)} className="btn btn-outline">
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button type="button" disabled={savingEdit} onClick={handleSaveEditLink} className="btn btn-primary" style={{ fontWeight: 800 }}>
                <Save size={15} />
                {savingEdit ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ التعديلات' : 'Save Changes')}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmModal.open}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        isDanger={confirmModal.danger}
        onConfirm={confirmModal.action}
        onClose={() => setConfirmModal(prev => ({ ...prev, open: false }))}
      />
    </div>
  )
}
