import React, { useEffect, useState, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Briefcase,
  Users,
  Calendar,
  MapPin,
  Phone,
  MessageCircle,
  ExternalLink,
  Save,
  SlidersHorizontal,
  FileText
} from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { adminApi } from '../../api/admin.api'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import StatusBadge from '../../components/ui/StatusBadge'

const REQUEST_STATUSES = [
  { value: 'Pending', labelAr: 'قيد الانتظار (Pending)', labelEn: 'Pending' },
  { value: 'Processing', labelAr: 'جاري التنفيذ (Processing)', labelEn: 'Processing' },
  { value: 'Completed', labelAr: 'مكتمل (Completed)', labelEn: 'Completed' },
  { value: 'Cancelled', labelAr: 'ملغي (Cancelled)', labelEn: 'Cancelled' },
  { value: 'Closed', labelAr: 'مغلق (Closed)', labelEn: 'Closed' }
]

export default function AdminRequestDetail() {
  const { id } = useParams()
  const { isRtl } = useLanguage()
  const { showToast } = useToast()
  const BackIcon = isRtl ? ArrowRight : ArrowLeft

  const [request, setRequest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('Pending')
  const [adminNotes, setAdminNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const fetchDetail = useCallback(() => {
    setLoading(true)
    adminApi
      .getRequestById(id)
      .then((res) => {
        const doc = res.data?.data
        setRequest(doc)
        setStatus(doc?.status || 'Pending')
        setAdminNotes(doc?.adminNotes || '')
      })
      .catch((err) => {
        showToast(err.response?.data?.message || (isRtl ? 'تعذر تحميل تفاصيل الطلب' : 'Failed to load request'), 'error')
      })
      .finally(() => setLoading(false))
  }, [id, isRtl, showToast])

  useEffect(() => {
    fetchDetail()
  }, [fetchDetail])

  const handleSave = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      await adminApi.updateRequestStatus(id, status, adminNotes)
      showToast(isRtl ? 'تم تحديث الطلب بنجاح' : 'Request updated successfully', 'success')
      fetchDetail()
    } catch (err) {
      showToast(err.response?.data?.message || (isRtl ? 'فشل تحديث الطلب' : 'Update failed'), 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div style={{ padding: '4rem 0', textAlign: 'center' }}>
        <LoadingSpinner />
      </div>
    )
  }

  if (!request) {
    return (
      <div className="container" style={{ padding: '4rem 1rem', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.75rem' }}>
          {isRtl ? 'طلب التوظيف غير موجود' : 'Recruitment request not found'}
        </h2>
        <Link to="/admin/recruitment-requests" className="btn btn-primary btn-sm">
          {isRtl ? 'العودة إلى قائمة الطلبات' : 'Back to Requests'}
        </Link>
      </div>
    )
  }

  const company = request.companyId
  const job = request.jobId
  const category = request.categoryId
  const returned = Array.isArray(request.candidatesReturned) ? request.candidatesReturned : []
  const filters = request.filters || {}

  return (
    <div style={{ padding: 'clamp(1.25rem, 3vw, 2rem) 0 3.5rem', background: '#fafafa', minHeight: '88vh' }}>
      <div className="container" style={{ maxWidth: '1200px' }}>
        {/* Back link */}
        <Link
          to="/admin/recruitment-requests"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.86rem',
            fontWeight: 700,
            color: '#52525b',
            marginBottom: '1.15rem',
            textDecoration: 'none'
          }}
        >
          <BackIcon size={16} />
          <span>{isRtl ? 'العودة إلى طلبات التوظيف' : 'Back to Recruitment Requests'}</span>
        </Link>

        {/* Header */}
        <div
          className="card"
          style={{
            padding: '1.5rem',
            borderRadius: '14px',
            border: '1.5px solid #e4e4e7',
            background: '#ffffff',
            marginBottom: '1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
              <span
                style={{
                  fontFamily: 'monospace',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  padding: '0.2rem 0.55rem',
                  borderRadius: '6px',
                  background: '#000000',
                  color: '#ffffff'
                }}
              >
                {request.requestNumber || request._id}
              </span>
              <StatusBadge status={request.status || 'Pending'} />
            </div>
            <h1 style={{ fontSize: 'clamp(1.3rem, 3vw, 1.7rem)', fontWeight: 900, color: '#000000', margin: 0 }}>
              {isRtl ? (job?.nameAr || job?.name || 'طلب توظيف') : (job?.name || job?.nameAr || 'Recruitment Request')}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.4rem', fontSize: '0.84rem', color: '#52525b', fontWeight: 600 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Building2 size={14} />
                {company?.companyName || (isRtl ? 'شركة غير معروفة' : 'Unknown company')}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Calendar size={14} />
                {new Date(request.createdAt).toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
              </span>
            </div>
          </div>

          {company?._id && (
            <Link
              to={`/admin/companies/${company._id}`}
              className="btn btn-outline btn-sm"
              style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Building2 size={14} />
              <span>{isRtl ? 'فتح ملف الشركة' : 'Open Company Profile'}</span>
            </Link>
          )}
        </div>

        {/* Summary KPIs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
          <div className="card" style={{ padding: '1.1rem', borderRadius: '12px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#71717a' }}>{isRtl ? 'العدد المطلوب' : 'Quantity Requested'}</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#000000', marginTop: 4 }}>{request.quantityRequested || 1}</div>
          </div>
          <div className="card" style={{ padding: '1.1rem', borderRadius: '12px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#71717a' }}>{isRtl ? 'المرشحون المطابقون' : 'Candidates Returned'}</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#000000', marginTop: 4 }}>{returned.length}</div>
          </div>
          <div className="card" style={{ padding: '1.1rem', borderRadius: '12px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#71717a' }}>{isRtl ? 'القطاع الوظيفي' : 'Category'}</div>
            <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#18181b', marginTop: 8 }}>
              {category ? (isRtl ? (category.nameAr || category.name) : (category.name || category.nameAr)) : '—'}
            </div>
          </div>
          <div className="card" style={{ padding: '1.1rem', borderRadius: '12px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#71717a' }}>{isRtl ? 'بحث مباشر' : 'Search More'}</div>
            {job?._id ? (
              <Link
                to={`/admin/search?jobId=${job._id}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 800, fontSize: '0.88rem', color: '#000000', marginTop: 8, textDecoration: 'underline' }}
              >
                <span>{isRtl ? 'فتح في البحث الشامل' : 'Open in Admin Search'}</span>
                <ExternalLink size={13} />
              </Link>
            ) : (
              <span style={{ fontSize: '0.85rem', color: '#71717a' }}>—</span>
            )}
          </div>
        </div>

        {/* Two-column layout: Details + Status Form */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
          {/* Company & Filters */}
          <div className="card" style={{ padding: '1.35rem', borderRadius: '14px' }}>
            <h2 style={{ fontSize: '1.02rem', fontWeight: 800, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <SlidersHorizontal size={16} />
              <span>{isRtl ? 'معايير البحث المطلوبة وبيانات الشركة' : 'Applied Filters & Company Info'}</span>
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', fontSize: '0.85rem' }}>
              <div style={{ padding: '0.65rem', background: '#fafafa', borderRadius: '8px', border: '1px solid #f4f4f5' }}>
                <div style={{ fontSize: '0.7rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'المحافظة' : 'Governorate'}</div>
                <div style={{ fontWeight: 700, marginTop: 2 }}>{filters.governorate || company?.governorate || '—'}</div>
              </div>
              <div style={{ padding: '0.65rem', background: '#fafafa', borderRadius: '8px', border: '1px solid #f4f4f5' }}>
                <div style={{ fontSize: '0.7rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'المنطقة' : 'Area'}</div>
                <div style={{ fontWeight: 700, marginTop: 2 }}>{filters.area || company?.area || '—'}</div>
              </div>
              <div style={{ padding: '0.65rem', background: '#fafafa', borderRadius: '8px', border: '1px solid #f4f4f5' }}>
                <div style={{ fontSize: '0.7rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'الخبرة' : 'Experience'}</div>
                <div style={{ fontWeight: 700, marginTop: 2 }}>
                  {filters.minExperience || 0}{filters.maxExperience ? ` - ${filters.maxExperience}` : '+'} {isRtl ? 'سنة' : 'yrs'}
                </div>
              </div>
              <div style={{ padding: '0.65rem', background: '#fafafa', borderRadius: '8px', border: '1px solid #f4f4f5' }}>
                <div style={{ fontSize: '0.7rem', color: '#71717a', fontWeight: 700 }}>{isRtl ? 'المؤهل' : 'Qualification'}</div>
                <div style={{ fontWeight: 700, marginTop: 2 }}>{filters.qualification || '—'}</div>
              </div>
            </div>

            {company && (
              <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #f4f4f5', fontSize: '0.84rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {company.email && <div><strong>{isRtl ? 'البريد:' : 'Email:'}</strong> {company.email}</div>}
                {company.phone && <div><strong>{isRtl ? 'الهاتف:' : 'Phone:'}</strong> <span dir="ltr" style={{ fontFamily: 'monospace' }}>{company.phone}</span></div>}
              </div>
            )}

            {request.notes && (
              <div style={{ marginTop: '1rem', padding: '0.8rem', borderRadius: '8px', background: '#f4f4f5', fontSize: '0.84rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#52525b', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <FileText size={13} /> {isRtl ? 'ملاحظات الشركة' : 'Company Notes'}
                </div>
                <p style={{ margin: 0, color: '#18181b' }}>{request.notes}</p>
              </div>
            )}
          </div>

          {/* Update Status Form */}
          <div className="card" style={{ padding: '1.35rem', borderRadius: '14px' }}>
            <h2 style={{ fontSize: '1.02rem', fontWeight: 800, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Briefcase size={16} />
              <span>{isRtl ? 'إدارة حالة الطلب' : 'Manage Request Status'}</span>
            </h2>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontWeight: 700 }}>{isRtl ? 'الحالة' : 'Status'}</label>
                <select
                  className="form-control"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  style={{ minHeight: 42, fontWeight: 600 }}
                >
                  {REQUEST_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>{isRtl ? s.labelAr : s.labelEn}</option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontWeight: 700 }}>{isRtl ? 'ملاحظات الإدارة' : 'Admin Notes'}</label>
                <textarea
                  className="form-control"
                  rows={4}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder={isRtl ? 'أضف ملاحظات المتابعة مع الشركة أو المرشحين...' : 'Add internal follow-up notes...'}
                />
              </div>

              <div>
                <button type="submit" disabled={saving} className="btn btn-primary" style={{ fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Save size={15} />
                  <span>{saving ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ التغييرات' : 'Save Changes')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Returned Candidates Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: '14px' }}>
          <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e4e4e7', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={17} />
            <h2 style={{ fontSize: '1rem', fontWeight: 800, margin: 0 }}>
              {isRtl ? `المرشحون المرتبطون بالطلب (${returned.length})` : `Matched Candidates (${returned.length})`}
            </h2>
          </div>

          {returned.length === 0 ? (
            <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#71717a', fontSize: '0.9rem' }}>
              {isRtl ? 'لا يوجد مرشحون مرفقون بهذا الطلب.' : 'No candidates attached to this request.'}
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', minWidth: 680, borderCollapse: 'collapse', textAlign: isRtl ? 'right' : 'left', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ background: '#f4f4f5', borderBottom: '1px solid #e4e4e7', color: '#3f3f46', fontSize: '0.78rem', fontWeight: 800 }}>
                    <th style={{ padding: '0.75rem 1rem' }}>{isRtl ? 'المرشح' : 'Candidate'}</th>
                    <th style={{ padding: '0.75rem 1rem' }}>{isRtl ? 'الهاتف' : 'Phone'}</th>
                    <th style={{ padding: '0.75rem 1rem' }}>{isRtl ? 'المسمى الوظيفي' : 'Job Title'}</th>
                    <th style={{ padding: '0.75rem 1rem' }}>{isRtl ? 'الموقع' : 'Location'}</th>
                    <th style={{ padding: '0.75rem 1rem' }}>{isRtl ? 'الحالة' : 'Status'}</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>{isRtl ? 'الملف' : 'Profile'}</th>
                  </tr>
                </thead>
                <tbody>
                  {returned.map((c) => {
                    const cleanPhone = (c.phone || '').replace(/[\s\-+]/g, '')
                    const waNum = cleanPhone.startsWith('0') ? `20${cleanPhone.slice(1)}` : cleanPhone
                    return (
                      <tr key={c._id} style={{ borderBottom: '1px solid #f4f4f5' }}>
                        <td style={{ padding: '0.8rem 1rem', fontWeight: 800, color: '#09090b' }}>{c.fullName}</td>
                        <td style={{ padding: '0.8rem 1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                            <span style={{ fontFamily: 'monospace', fontWeight: 700, direction: 'ltr' }}>{c.phone}</span>
                            <a href={`tel:${c.phone}`} style={{ color: '#2563eb' }} title="Call"><Phone size={13} /></a>
                            <a href={`https://wa.me/${waNum}`} target="_blank" rel="noreferrer" style={{ color: '#059669' }} title="WhatsApp"><MessageCircle size={13} /></a>
                          </div>
                        </td>
                        <td style={{ padding: '0.8rem 1rem' }}>
                          {c.desiredJobId ? (isRtl ? (c.desiredJobId.nameAr || c.desiredJobId.name) : (c.desiredJobId.name || c.desiredJobId.nameAr)) : '—'}
                        </td>
                        <td style={{ padding: '0.8rem 1rem', color: '#52525b' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <MapPin size={12} /> {c.area || '—'}{c.governorate ? ` · ${c.governorate}` : ''}
                          </span>
                        </td>
                        <td style={{ padding: '0.8rem 1rem' }}>
                          <StatusBadge status={c.availabilityStatus || 'Available'} />
                        </td>
                        <td style={{ padding: '0.8rem 1rem', textAlign: 'center' }}>
                          <Link
                            to={`/admin/candidates/${c._id}`}
                            className="btn btn-outline btn-sm"
                            style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem', fontWeight: 700 }}
                          >
                            <ExternalLink size={12} />
                            <span>{isRtl ? 'عرض' : 'View'}</span>
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
