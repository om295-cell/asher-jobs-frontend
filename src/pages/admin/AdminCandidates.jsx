import React, { useEffect, useState, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { adminApi } from '../../api/admin.api'
import { jobsApi } from '../../api/jobs.api'
import {
  Users,
  Search,
  Eye,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Phone,
  FileSpreadsheet,
  X,
  Copy,
  Check,
  MessageCircle,
  RefreshCw
} from 'lucide-react'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import StatusBadge from '../../components/ui/StatusBadge'
import Pagination from '../../components/ui/Pagination'
import ConfirmModal from '../../components/modals/ConfirmModal'
import EmptyState from '../../components/ui/EmptyState'
import CandidateExcelImportModal from '../../components/modals/CandidateExcelImportModal'

export default function AdminCandidates() {
  const { isRtl } = useLanguage()
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [candidates, setCandidates] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  const [categories, setCategories] = useState([])
  const [jobs, setJobs] = useState([])

  // Filters
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '')
  const [availability, setAvailability] = useState(searchParams.get('availability') || '')
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '')
  const [jobId, setJobId] = useState(searchParams.get('jobId') || '')

  // Modal actions
  const [confirmModal, setConfirmModal] = useState({ open: false, title: '', message: '', action: null })
  const [importModalOpen, setImportModalOpen] = useState(searchParams.get('import') === 'true')
  const [copiedPhoneId, setCopiedPhoneId] = useState(null)

  const handleCopyPhone = (cand) => {
    if (!cand.phone) return
    navigator.clipboard?.writeText(cand.phone).then(() => {
      setCopiedPhoneId(cand._id)
      showToast(isRtl ? 'تم نسخ رقم الهاتف' : 'Phone number copied', 'success')
      setTimeout(() => setCopiedPhoneId(prev => (prev === cand._id ? null : prev)), 1500)
    }).catch(() => {})
  }

  const getAvailabilityStyle = (status) => {
    switch (status) {
      case 'Available':
        return { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46' }
      case 'Contacted':
        return { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af' }
      case 'Interviewing':
        return { bg: '#fef3c7', border: '#fde68a', color: '#92400e' }
      case 'Hired':
        return { bg: '#f4f4f5', border: '#d4d4d8', color: '#18181b' }
      case 'Not Available':
        return { bg: '#fef2f2', border: '#fecaca', color: '#991b1b' }
      default:
        return { bg: '#ffffff', border: '#d4d4d8', color: '#18181b' }
    }
  }

  useEffect(() => {
    if (searchParams.get('import') === 'true') {
      setImportModalOpen(true)
    }
  }, [searchParams])

  // Fetch categories & jobs for filter dropdowns
  useEffect(() => {
    Promise.all([jobsApi.getCategories(), jobsApi.getJobs()])
      .then(([catRes, jobRes]) => {
        setCategories(catRes.data?.data || [])
        setJobs(jobRes.data?.data || [])
      })
      .catch(() => {})
  }, [])

  const fetchCandidates = useCallback((targetPage = 1) => {
    setLoading(true)
    const params = { page: targetPage, limit: 15 }
    if (keyword) params.keyword = keyword
    if (availability) params.availability = availability
    if (categoryId) params.categoryId = categoryId
    if (jobId) params.jobId = jobId

    adminApi.listCandidates(params)
      .then(res => {
        setCandidates(res.data?.data || [])
        setTotal(res.data?.pagination?.total || 0)
        setTotalPages(res.data?.pagination?.totalPages || res.data?.pagination?.pages || 1)
        setPage(targetPage)
      })
      .catch(err => {
        showToast(err.response?.data?.message || (isRtl ? 'فشل تحميل بيانات المرشحين' : 'Failed to load candidates'), 'error')
      })
      .finally(() => setLoading(false))
  }, [keyword, availability, categoryId, jobId, isRtl, showToast])

  useEffect(() => {
    fetchCandidates(1)
  }, [fetchCandidates])

  const handleFilterSubmit = (e) => {
    e.preventDefault()
    fetchCandidates(1)
  }

  const handleToggleBlock = (candidate) => {
    const isCurrentlyBlocked = candidate.accountStatus === 'blocked' || candidate.userId?.isBlocked
    const newBlockedState = !isCurrentlyBlocked

    setConfirmModal({
      open: true,
      title: newBlockedState
        ? (isRtl ? 'حظر حساب المرشح' : 'Block Candidate Account')
        : (isRtl ? 'إلغاء حظر المرشح' : 'Unblock Candidate'),
      message: newBlockedState
        ? (isRtl ? `هل أنت متأكد من حظر حساب "${candidate.fullName}"؟ لن يتمكن من تسجيل الدخول.` : `Are you sure you want to block "${candidate.fullName}"?`)
        : (isRtl ? `هل تريد إعادة تفعيل حساب "${candidate.fullName}"؟` : `Restore access for "${candidate.fullName}"?`),
      confirmText: newBlockedState ? (isRtl ? 'حظر الحساب' : 'Block Account') : (isRtl ? 'تفعيل' : 'Unblock'),
      danger: newBlockedState,
      action: async () => {
        try {
          await adminApi.toggleBlockCandidate(candidate._id, newBlockedState, newBlockedState ? 'Admin action' : '')
          showToast(newBlockedState ? (isRtl ? 'تم حظر المرشح بنجاح' : 'Candidate blocked') : (isRtl ? 'تم رفع الحظر بنجاح' : 'Candidate unblocked'), 'success')
          fetchCandidates(page)
        } catch (err) {
          showToast(err.response?.data?.message || 'Action failed', 'error')
        }
      }
    })
  }

  const handleDelete = (candidate) => {
    setConfirmModal({
      open: true,
      title: isRtl ? 'حذف ملف المرشح' : 'Delete Candidate Profile',
      message: isRtl
        ? `هل أنت متأكد من حذف ملف "${candidate.fullName}"؟ سيتم إخفاء الملف من نتائج البحث.`
        : `Are you sure you want to delete profile for "${candidate.fullName}"?`,
      confirmText: isRtl ? 'حذف الملف' : 'Delete',
      danger: true,
      action: async () => {
        try {
          await adminApi.deleteCandidate(candidate._id)
          showToast(isRtl ? 'تم حذف ملف المرشح بنجاح' : 'Candidate profile deleted', 'success')
          fetchCandidates(page)
        } catch (err) {
          showToast(err.response?.data?.message || 'Delete failed', 'error')
        }
      }
    })
  }

  const handleStatusChange = async (candidateId, newStatus) => {
    try {
      await adminApi.updateCandidateStatus(candidateId, newStatus)
      showToast(isRtl ? 'تم تحديث حالة المرشح' : 'Candidate availability updated', 'success')
      fetchCandidates(page)
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error')
    }
  }

  return (
    <div style={{ background: 'var(--bg-page)', minHeight: '85vh' }}>
      <div className="admin-page-shell">
        {/* Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <h1 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.625rem)', fontWeight: 900, color: 'var(--slate-900)', letterSpacing: '-0.02em' }}>
              {isRtl ? 'إدارة قاعدة بيانات المرشحين' : 'Candidate Database Management'}
            </h1>
            <p style={{ color: 'var(--slate-500)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
              {isRtl ? `إجمالي المسجلين: ${total.toLocaleString('ar-EG')} مرشح` : `Total registered: ${total.toLocaleString()} candidates`}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => fetchCandidates(page)}
              className="btn btn-outline"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, padding: '0.58rem 0.9rem', borderRadius: '10px', background: '#fff' }}
              title={isRtl ? 'تحديث القائمة' : 'Refresh list'}
            >
              <RefreshCw size={15} className={loading ? 'spin' : ''} />
              {isRtl ? 'تحديث' : 'Refresh'}
            </button>
            <Link
              to="/admin/search"
              className="btn btn-outline"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontWeight: 800,
                padding: '0.58rem 1.05rem',
                borderRadius: '10px',
                background: '#ffffff',
                borderColor: '#000000'
              }}
            >
              <Search size={16} />
              {isRtl ? 'البحث الشامل (Platinum)' : 'Search (Platinum)'}
            </Link>
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="btn btn-primary"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontWeight: 800,
                padding: '0.58rem 1.15rem',
                borderRadius: '10px'
              }}
            >
              <FileSpreadsheet size={17} />
              {isRtl ? 'استيراد Excel' : 'Import Excel'}
            </button>
          </div>
        </div>

        {/* Filters Box */}
        <div className="card card-responsive" style={{ marginBottom: '1.5rem' }}>
          <form onSubmit={handleFilterSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '1rem', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">{isRtl ? 'بحث بالاسم / الهاتف / المنطقة' : 'Search Name / Phone / Area'}</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder={isRtl ? 'مثال: محمد، 010...' : 'e.g. Ahmed, 010...'}
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">{isRtl ? 'القطاع الوظيفي' : 'Category'}</label>
              <select className="form-control" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">{isRtl ? 'جميع القطاعات' : 'All Categories'}</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {isRtl ? (c.nameAr || c.name) : (c.name || c.nameAr)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">{isRtl ? 'المسمى الوظيفي' : 'Job Title'}</label>
              <select className="form-control" value={jobId} onChange={(e) => setJobId(e.target.value)}>
                <option value="">{isRtl ? 'جميع المسميات الوظيفية' : 'All Positions'}</option>
                {jobs.map((j) => (
                  <option key={j._id} value={j._id}>
                    {isRtl ? (j.nameAr || j.name) : (j.name || j.nameAr)}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">{isRtl ? 'حالة التوفر' : 'Availability'}</label>
              <select className="form-control" value={availability} onChange={(e) => setAvailability(e.target.value)}>
                <option value="">{isRtl ? 'الكل' : 'All'}</option>
                <option value="Available">{isRtl ? 'متاح للعمل (Available)' : 'Available'}</option>
                <option value="Contacted">{isRtl ? 'تم التواصل (Contacted)' : 'Contacted'}</option>
                <option value="Interviewing">{isRtl ? 'قيد المقابلة (Interviewing)' : 'Interviewing'}</option>
                <option value="Hired">{isRtl ? 'تم التوظيف (Hired)' : 'Hired'}</option>
                <option value="Not Available">{isRtl ? 'غير متاح (Not Available)' : 'Not Available'}</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary" style={{ flex: '1 1 120px' }}>
                <Search size={16} />
                {isRtl ? 'تصفية' : 'Filter'}
              </button>
              <button
                type="button"
                className="btn"
                style={{ flex: '1 1 100px', background: 'var(--slate-100)', color: 'var(--slate-700)' }}
                onClick={() => {
                  setKeyword('')
                  setCategoryId('')
                  setJobId('')
                  setAvailability('')
                  setSearchParams({})
                  setTimeout(() => fetchCandidates(1), 0)
                }}
              >
                {isRtl ? 'إعادة ضبط' : 'Reset'}
              </button>
            </div>
          </form>
        </div>

        {/* Active Job Filter Banner */}
        {jobId && (
          <div style={{
            marginBottom: '1.25rem',
            padding: '0.75rem 1rem',
            background: 'linear-gradient(135deg, #eff6ff 0%, #e0f2fe 100%)',
            border: '1px solid #93c5fd',
            borderRadius: 'var(--radius-md, 10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.1rem' }}>🎯</span>
              <span style={{ fontSize: '0.9375rem', color: '#1e40af', fontWeight: 700 }}>
                {isRtl ? 'تصفية المرشحين حسب المسمى الوظيفي:' : 'Filtered by position:'}{' '}
                <span style={{ color: '#0f172a', background: '#fff', padding: '0.2rem 0.6rem', borderRadius: '6px', border: '1px solid #bfdbfe' }}>
                  {jobs.find(j => j._id === jobId)?.nameAr || jobs.find(j => j._id === jobId)?.name || jobId}
                </span>
              </span>
            </div>
            <button
              onClick={() => {
                setJobId('')
                const newParams = new URLSearchParams(searchParams)
                newParams.delete('jobId')
                setSearchParams(newParams)
              }}
              className="btn btn-sm"
              style={{ background: '#fff', color: '#1e40af', borderColor: '#93c5fd', fontWeight: 700, padding: '0.3rem 0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
            >
              <X size={14} />
              {isRtl ? 'إلغاء تصفية المسمى وعرض الجميع' : 'Show All Candidates'}
            </button>
          </div>
        )}

        {/* Candidates Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: '3rem' }}>
              <LoadingSpinner />
            </div>
          ) : candidates.length === 0 ? (
            <EmptyState
              icon={Users}
              title={isRtl ? 'لا يوجد مرشحون متطابقون' : 'No candidates found'}
              description={isRtl ? 'جرب تغيير شروط البحث أو الفلاتر أعلاه.' : 'Try adjusting your search criteria.'}
            />
          ) : (
            <div className="table-responsive">
              <table className="data-table" style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', textAlign: isRtl ? 'right' : 'left', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ background: 'var(--slate-50)', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-600)' }}>
                      {isRtl ? 'المرشح' : 'Candidate'}
                    </th>
                    <th style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-600)' }}>
                      {isRtl ? 'الوظيفة المستهدفة' : 'Desired Job'}
                    </th>
                    <th style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-600)' }}>
                      {isRtl ? 'المنطقة' : 'Location'}
                    </th>
                    <th style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-600)' }}>
                      {isRtl ? 'الخبرة' : 'Exp.'}
                    </th>
                    <th style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-600)' }}>
                      {isRtl ? 'حالة التوفر' : 'Availability'}
                    </th>
                    <th style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-600)' }}>
                      {isRtl ? 'حالة الحساب' : 'Status'}
                    </th>
                    <th style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-600)', textAlign: 'center' }}>
                      {isRtl ? 'الإجراءات' : 'Actions'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((cand) => {
                    const isBlocked = cand.accountStatus === 'blocked' || cand.userId?.isBlocked
                    return (
                      <tr key={cand._id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}>
                        <td style={{ padding: '0.875rem 1rem' }}>
                          <Link
                            to={`/admin/candidates/${cand._id}`}
                            style={{ fontWeight: 800, color: 'var(--slate-900)', textDecoration: 'none' }}
                          >
                            {cand.fullName}
                          </Link>
                          <div style={{ color: 'var(--slate-500)', fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                            <span dir="ltr" style={{ fontFamily: "'Inter', monospace", fontWeight: 600, color: '#3f3f46' }}>{cand.phone}</span>
                            {cand.phone && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  style={{ width: 22, height: 22 }}
                                  onClick={() => handleCopyPhone(cand)}
                                  title={isRtl ? 'نسخ الرقم' : 'Copy phone'}
                                >
                                  {copiedPhoneId === cand._id ? <Check size={11} /> : <Copy size={11} />}
                                </button>
                                <a
                                  href={`tel:${cand.phone}`}
                                  className="admin-icon-btn"
                                  style={{ width: 22, height: 22 }}
                                  title={isRtl ? 'اتصال مباشر' : 'Call'}
                                >
                                  <Phone size={11} />
                                </a>
                                <a
                                  href={`https://wa.me/2${String(cand.phone).replace(/\D/g, '').replace(/^20?/, '')}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="admin-icon-btn"
                                  style={{ width: 22, height: 22, color: '#15803d', borderColor: '#bbf7d0' }}
                                  title={isRtl ? 'واتساب' : 'WhatsApp'}
                                >
                                  <MessageCircle size={11} />
                                </a>
                              </span>
                            )}
                          </div>
                        </td>

                        <td style={{ padding: '0.875rem 1rem' }}>
                          <div style={{ fontWeight: 600, color: 'var(--accent)' }}>
                            {isRtl ? (cand.desiredJobId?.nameAr || cand.desiredJobId?.name) : (cand.desiredJobId?.name || cand.desiredJobId?.nameAr)}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--slate-400)' }}>
                            {isRtl ? (cand.categoryId?.nameAr || cand.categoryId?.name) : (cand.categoryId?.name || cand.categoryId?.nameAr)}
                          </div>
                        </td>

                        <td style={{ padding: '0.875rem 1rem', color: 'var(--slate-700)' }}>
                          <div>{cand.governorate || '—'}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--slate-500)' }}>{cand.area || ''}</div>
                        </td>

                        <td style={{ padding: '0.875rem 1rem', color: 'var(--slate-700)' }}>
                          {cand.yearsOfExperience || 0} {isRtl ? 'سنة' : 'yrs'}
                        </td>

                        <td style={{ padding: '0.875rem 1rem' }}>
                          {(() => {
                            const st = getAvailabilityStyle(cand.availabilityStatus || 'Available')
                            return (
                              <select
                                style={{
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  padding: '0.3rem 0.55rem',
                                  borderRadius: '8px',
                                  border: `1px solid ${st.border}`,
                                  background: st.bg,
                                  color: st.color,
                                  cursor: 'pointer'
                                }}
                                value={cand.availabilityStatus || 'Available'}
                                onChange={(e) => handleStatusChange(cand._id, e.target.value)}
                              >
                                <option value="Available">{isRtl ? 'متاح للعمل' : 'Available'}</option>
                                <option value="Contacted">{isRtl ? 'تم التواصل' : 'Contacted'}</option>
                                <option value="Interviewing">{isRtl ? 'قيد المقابلة' : 'Interviewing'}</option>
                                <option value="Hired">{isRtl ? 'تم التوظيف' : 'Hired'}</option>
                                <option value="Not Available">{isRtl ? 'غير متاح' : 'Not Available'}</option>
                              </select>
                            )
                          })()}
                        </td>

                        <td style={{ padding: '0.875rem 1rem' }}>
                          {isBlocked ? (
                            <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-full)', background: 'var(--rose-light)', color: 'var(--rose)', fontWeight: 700 }}>
                              {isRtl ? 'محظور' : 'Blocked'}
                            </span>
                          ) : (
                            <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-full)', background: 'var(--emerald-light)', color: 'var(--emerald)', fontWeight: 700 }}>
                              {isRtl ? 'نشط' : 'Active'}
                            </span>
                          )}
                        </td>

                        <td style={{ padding: '0.875rem 1rem', textAlign: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.375rem' }}>
                            <Link
                              to={`/admin/candidates/${cand._id}`}
                              className="btn"
                              style={{ padding: '0.35rem', background: 'var(--slate-100)', color: 'var(--slate-700)' }}
                              title={isRtl ? 'عرض التفاصيل' : 'View Details'}
                            >
                              <Eye size={15} />
                            </Link>

                            <button
                              onClick={() => handleToggleBlock(cand)}
                              className="btn"
                              style={{
                                padding: '0.35rem',
                                background: isBlocked ? 'var(--emerald-light)' : 'var(--amber-light)',
                                color: isBlocked ? 'var(--emerald)' : 'var(--amber)'
                              }}
                              title={isBlocked ? (isRtl ? 'إلغاء الحظر' : 'Unblock') : (isRtl ? 'حظر الحساب' : 'Block')}
                            >
                              {isBlocked ? <ShieldCheck size={15} /> : <ShieldAlert size={15} />}
                            </button>

                            <button
                              onClick={() => handleDelete(cand)}
                              className="btn"
                              style={{ padding: '0.35rem', background: 'var(--rose-light)', color: 'var(--rose)' }}
                              title={isRtl ? 'حذف الملف' : 'Delete Profile'}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div style={{ padding: '1rem', borderTop: '1px solid var(--border)' }}>
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                total={total}
                onPageChange={(p) => fetchCandidates(p)}
              />
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmModal.open}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        isDanger={confirmModal.danger}
        onConfirm={confirmModal.action}
        onClose={() => setConfirmModal(prev => ({ ...prev, open: false }))}
      />

      <CandidateExcelImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        categories={categories}
        onFinished={() => fetchCandidates(1)}
      />
    </div>
  )
}
