import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle,
  ExternalLink,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  X
} from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { adminApi } from '../../api/admin.api'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import StatusBadge from '../../components/ui/StatusBadge'
import Pagination from '../../components/ui/Pagination'
import EmptyState from '../../components/ui/EmptyState'

const REPORT_TYPE_LABELS = {
  INCORRECT_PHONE: { ar: 'رقم هاتف غير صحيح', en: 'Incorrect Phone' },
  OUTDATED_INFO: { ar: 'بيانات قديمة', en: 'Outdated Info' },
  NOT_AVAILABLE: { ar: 'المرشح غير متاح', en: 'Not Available' },
  DUPLICATE_CANDIDATE: { ar: 'مرشح مكرر', en: 'Duplicate Candidate' },
  INAPPROPRIATE_CONTENT: { ar: 'محتوى غير مناسب', en: 'Inappropriate Content' },
  OTHER: { ar: 'ملاحظة عامة', en: 'Other' }
}

export default function AdminReports() {
  const { isRtl } = useLanguage()
  const { showToast } = useToast()

  const [reports, setReports] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  const [statusFilter, setStatusFilter] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [resolveModal, setResolveModal] = useState({ open: false, report: null, status: 'Resolved', notes: '' })
  const [saving, setSaving] = useState(false)

  const fetchReports = useCallback((targetPage = 1) => {
    setLoading(true)
    const params = { page: targetPage, limit: 15 }
    if (statusFilter) params.status = statusFilter

    adminApi.listReports(params)
      .then((res) => {
        setReports(res.data?.data || [])
        setTotal(res.data?.pagination?.total || 0)
        setTotalPages(res.data?.pagination?.totalPages || res.data?.pagination?.pages || 1)
        setPage(targetPage)
      })
      .catch((err) => {
        showToast(err.response?.data?.message || (isRtl ? 'فشل تحميل البلاغات' : 'Failed to load reports'), 'error')
      })
      .finally(() => setLoading(false))
  }, [isRtl, showToast, statusFilter])

  useEffect(() => {
    fetchReports(1)
  }, [fetchReports])

  const filteredReports = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    if (!q) return reports
    return reports.filter((rep) => {
      const candName = (rep.candidateId?.fullName || '').toLowerCase()
      const candPhone = (rep.candidateId?.phone || '').toLowerCase()
      const compName = (rep.companyId?.companyName || '').toLowerCase()
      const desc = (rep.description || rep.notes || '').toLowerCase()
      const type = (rep.type || rep.reason || '').toLowerCase()
      return candName.includes(q) || candPhone.includes(q) || compName.includes(q) || desc.includes(q) || type.includes(q)
    })
  }, [reports, searchTerm])

  const handleOpenResolve = (report, defaultStatus = 'Resolved') => {
    setResolveModal({
      open: true,
      report,
      status: defaultStatus,
      notes: report.adminNotes || report.resolutionNotes || ''
    })
  }

  const handleResolveSubmit = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      await adminApi.resolveReport(resolveModal.report._id, {
        status: resolveModal.status,
        adminNotes: resolveModal.notes,
        resolutionNotes: resolveModal.notes
      })
      showToast(isRtl ? 'تم تحديث حالة البلاغ بنجاح' : 'Report updated successfully', 'success')
      setResolveModal({ open: false, report: null, status: 'Resolved', notes: '' })
      fetchReports(page)
    } catch (err) {
      showToast(err.response?.data?.message || (isRtl ? 'فشل تحديث البلاغ' : 'Action failed'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const getTypeLabel = (rep) => {
    const key = rep.type || rep.reason
    const match = REPORT_TYPE_LABELS[key]
    if (match) return isRtl ? match.ar : match.en
    return key || (isRtl ? 'ملاحظة عامة' : 'Report')
  }

  return (
    <div style={{ padding: 'clamp(1.25rem, 2.5vw, 2rem) clamp(1rem, 2.5vw, 1.75rem) 3rem', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: 'clamp(1.3rem, 3vw, 1.65rem)', fontWeight: 900, color: '#000000', margin: 0 }}>
              {isRtl ? 'ملاحظات وبلاغات الشركات' : 'Candidate Feedback & Reports'}
            </h1>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '0.18rem 0.6rem', borderRadius: '999px', background: '#f4f4f5', border: '1px solid #e4e4e7' }}>
              {total} {isRtl ? 'بلاغ' : 'total'}
            </span>
          </div>
          <p style={{ color: '#52525b', fontSize: '0.88rem', margin: '0.25rem 0 0' }}>
            {isRtl ? 'متابعة ملاحظات المصانع حول صحة بيانات وأرقام هواتف المرشحين' : 'Review company feedback regarding candidate details'}
          </p>
        </div>

        <button type="button" onClick={() => fetchReports(page)} className="btn btn-outline btn-sm" style={{ fontWeight: 700 }}>
          <RefreshCw size={15} />
          <span>{isRtl ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: '0.9rem 1rem', borderRadius: '12px', marginBottom: '1.15rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} style={{ position: 'absolute', top: '50%', [isRtl ? 'right' : 'left']: 11, transform: 'translateY(-50%)', color: '#71717a' }} />
          <input
            type="text"
            className="form-control"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={isRtl ? 'ابحث باسم المرشح أو الشركة أو التفاصيل...' : 'Search candidate, company, or details...'}
            style={{ minHeight: 39, padding: isRtl ? '0.45rem 2.1rem 0.45rem 0.75rem' : '0.45rem 0.75rem 0.45rem 2.1rem' }}
          />
        </div>

        <select
          className="form-control"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ width: 'auto', minWidth: 185, minHeight: 39, fontWeight: 600 }}
        >
          <option value="">{isRtl ? 'جميع الحالات' : 'All Statuses'}</option>
          <option value="Open">{isRtl ? 'مفتوح (Open)' : 'Open'}</option>
          <option value="Under Review">{isRtl ? 'قيد المراجعة (Under Review)' : 'Under Review'}</option>
          <option value="Resolved">{isRtl ? 'تم الحل (Resolved)' : 'Resolved'}</option>
          <option value="Rejected">{isRtl ? 'مرفوض (Rejected)' : 'Rejected'}</option>
        </select>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: '14px' }}>
        {loading ? (
          <div style={{ padding: '3.5rem' }}><LoadingSpinner /></div>
        ) : filteredReports.length === 0 ? (
          <EmptyState
            icon={CheckCircle}
            title={isRtl ? 'لا توجد بلاغات مطابقة' : 'No reports found'}
            description={isRtl ? 'قاعدة البيانات نقية ولا توجد ملاحظات معلقة.' : 'All clear! No matching reports.'}
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table" style={{ width: '100%', minWidth: '760px', borderCollapse: 'collapse', textAlign: isRtl ? 'right' : 'left', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ background: '#f4f4f5', borderBottom: '1px solid #e4e4e7' }}>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#3f3f46' }}>{isRtl ? 'المرشح المبلغ عنه' : 'Candidate'}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#3f3f46' }}>{isRtl ? 'الشركة المُبلّغة' : 'Reporting Company'}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#3f3f46' }}>{isRtl ? 'النوع' : 'Type'}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#3f3f46' }}>{isRtl ? 'التفاصيل' : 'Details'}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#3f3f46' }}>{isRtl ? 'الحالة' : 'Status'}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#3f3f46', textAlign: 'center' }}>{isRtl ? 'الإجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((rep) => {
                  const isOpen = rep.status === 'Open' || rep.status === 'Under Review'
                  const candId = rep.candidateId?._id || rep.candidateId
                  const compId = rep.companyId?._id || rep.companyId
                  return (
                    <tr key={rep._id} style={{ borderBottom: '1px solid #f4f4f5' }}>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <Link to={`/admin/candidates/${candId}`} style={{ fontWeight: 800, color: '#000000', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <span>{rep.candidateId?.fullName || (isRtl ? 'مرشح' : 'Candidate')}</span>
                          <ExternalLink size={12} style={{ color: '#71717a' }} />
                        </Link>
                        {rep.candidateId?.phone && (
                          <div style={{ color: '#52525b', fontSize: '0.78rem', fontFamily: 'monospace' }} dir="ltr">
                            {rep.candidateId.phone}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '0.85rem 1rem' }}>
                        {compId ? (
                          <Link to={`/admin/companies/${compId}`} style={{ fontWeight: 700, color: '#27272a' }}>
                            {rep.companyId?.companyName || (isRtl ? 'شركة' : 'Company')}
                          </Link>
                        ) : (
                          <span style={{ color: '#71717a' }}>—</span>
                        )}
                      </td>

                      <td style={{ padding: '0.85rem 1rem' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '0.18rem 0.55rem', borderRadius: '6px', background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' }}>
                          {getTypeLabel(rep)}
                        </span>
                      </td>

                      <td style={{ padding: '0.85rem 1rem', color: '#3f3f46', maxWidth: 280 }}>
                        <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                          {rep.description || rep.notes || '—'}
                        </div>
                        {(rep.adminNotes || rep.resolutionNotes) && (
                          <div style={{ marginTop: '0.3rem', fontSize: '0.75rem', color: '#15803d', fontWeight: 700 }}>
                            {isRtl ? 'رد الإدارة: ' : 'Admin note: '}{rep.adminNotes || rep.resolutionNotes}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '0.85rem 1rem' }}>
                        <StatusBadge status={rep.status} />
                      </td>

                      <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                        {isOpen ? (
                          <button
                            type="button"
                            onClick={() => handleOpenResolve(rep, 'Resolved')}
                            className="btn btn-primary btn-sm"
                            style={{ fontWeight: 700 }}
                          >
                            <ShieldCheck size={14} />
                            <span>{isRtl ? 'معالجة' : 'Resolve'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenResolve(rep, rep.status)}
                            className="btn btn-outline btn-sm"
                            style={{ fontSize: '0.75rem', fontWeight: 700 }}
                          >
                            {isRtl ? 'عرض / تعديل' : 'Edit'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ padding: '1rem', borderTop: '1px solid #f4f4f5' }}>
            <Pagination currentPage={page} totalPages={totalPages} total={total} onPageChange={(p) => fetchReports(p)} />
          </div>
        )}
      </div>

      {/* Resolve Modal */}
      {resolveModal.open && (
        <div
          className="modal-overlay"
          onClick={() => setResolveModal({ open: false, report: null, status: 'Resolved', notes: '' })}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}
        >
          <div
            className="card modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 480, width: '100%', padding: '1.5rem', borderRadius: '14px', border: '1.5px solid #000000' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 900, margin: 0 }}>
                {isRtl ? 'معالجة البلاغ' : 'Resolve Report'}
              </h2>
              <button
                type="button"
                onClick={() => setResolveModal({ open: false, report: null, status: 'Resolved', notes: '' })}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleResolveSubmit}>
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 700 }}>{isRtl ? 'تحديث الحالة' : 'Status'}</label>
                <select
                  className="form-control"
                  value={resolveModal.status}
                  onChange={(e) => setResolveModal((prev) => ({ ...prev, status: e.target.value }))}
                >
                  <option value="Under Review">{isRtl ? 'قيد المراجعة (Under Review)' : 'Under Review'}</option>
                  <option value="Resolved">{isRtl ? 'تم الحل وتحديث البيانات (Resolved)' : 'Resolved'}</option>
                  <option value="Rejected">{isRtl ? 'رفض البلاغ (Rejected)' : 'Rejected'}</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: 700 }}>{isRtl ? 'ملاحظات الإدارة' : 'Admin Resolution Notes'}</label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder={isRtl ? 'اكتب الإجراء المتخذ مع المرشح أو الشركة...' : 'Describe the action taken...'}
                  value={resolveModal.notes}
                  onChange={(e) => setResolveModal((prev) => ({ ...prev, notes: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setResolveModal({ open: false, report: null, status: 'Resolved', notes: '' })}
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary" style={{ fontWeight: 800 }}>
                  <Save size={15} />
                  <span>{saving ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ الإجراء' : 'Save')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
