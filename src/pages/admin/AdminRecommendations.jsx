import React, { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  Check,
  X,
  FileCheck,
  Filter,
  RefreshCw,
  Phone,
  Briefcase,
  AlertCircle,
  Edit,
  Save
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { recommendationApi } from '../../api/recommendation.api';
import { jobsApi } from '../../api/jobs.api';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Pagination from '../../components/ui/Pagination';

const CAREER_LEVELS = [
  'مبتدئ (1-3 سنوات)',
  'متوسط (3-5 سنوات)',
  'متقدم (5-7 سنوات)',
  'صاحب خبره كبيره (أكثر من 7 سنوات)'
];

export default function AdminRecommendations() {
  const { isRtl } = useLanguage();
  const { showToast } = useToast();

  const [requests, setRequests] = useState([]);
  const [statusCounts, setStatusCounts] = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Selected Request for Detail Modal
  const [selectedReq, setSelectedReq] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Person inline editing inside request modal
  const [allJobs, setAllJobs] = useState([]);
  const [editingPersonIdx, setEditingPersonIdx] = useState(null);
  const [personForm, setPersonForm] = useState({
    fullName: '',
    phone: '',
    titles: [{ jobId: '', careerLevel: CAREER_LEVELS[0] }]
  });
  const [savingPerson, setSavingPerson] = useState(false);

  useEffect(() => {
    jobsApi.getJobs().then(res => setAllJobs(res.data?.data || [])).catch(() => {});
  }, []);

  const startEditPerson = (p, idx) => {
    const existingTitles = Array.isArray(p.titles) && p.titles.length > 0
      ? p.titles.slice(0, 3).map(t => ({
          jobId: t.jobId?._id || t.jobId || '',
          careerLevel: t.careerLevel || CAREER_LEVELS[0]
        }))
      : [{ jobId: p.jobId?._id || p.jobId || '', careerLevel: p.careerLevel || CAREER_LEVELS[0] }];
    setEditingPersonIdx(idx);
    setPersonForm({
      fullName: p.fullName || '',
      phone: p.phone || '',
      titles: existingTitles
    });
  };

  const handleSavePerson = async () => {
    if (!selectedReq || editingPersonIdx === null) return;
    const validTitles = personForm.titles.filter(t => t.jobId);
    if (validTitles.length === 0) {
      showToast(isRtl ? 'اختر مسمى وظيفي واحد على الأقل' : 'Select at least one job title', 'warning');
      return;
    }
    try {
      setSavingPerson(true);
      const res = await recommendationApi.adminUpdatePerson(selectedReq._id, editingPersonIdx, {
        fullName: personForm.fullName,
        phone: personForm.phone,
        titles: validTitles
      });
      const updated = res.data?.data;
      if (updated) {
        setSelectedReq(updated);
        setRequests(prev => prev.map(r => (r._id === updated._id ? updated : r)));
      }
      setEditingPersonIdx(null);
      showToast(isRtl ? 'تم تحديث بيانات المرشح بنجاح' : 'Person updated successfully', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || (isRtl ? 'فشل تحديث البيانات' : 'Update failed'), 'error');
    } finally {
      setSavingPerson(false);
    }
  };

  // Fetch Requests
  const fetchRequests = useCallback((targetPage = 1) => {
    setLoading(true);
    const params = { page: targetPage, limit: 12 };
    if (statusFilter) params.status = statusFilter;
    if (searchTerm) params.search = searchTerm;

    recommendationApi
      .adminList(params)
      .then((res) => {
        setRequests(res.data?.data || []);
        setStatusCounts(res.data?.statusCounts || { pending: 0, approved: 0, rejected: 0, total: 0 });
        setTotal(res.data?.pagination?.total || 0);
        setTotalPages(res.data?.pagination?.totalPages || res.data?.pagination?.pages || 1);
        setPage(targetPage);
      })
      .catch((err) => {
        showToast(err.response?.data?.message || 'فشل تحميل طلبات الترشيح', 'error');
      })
      .finally(() => setLoading(false));
  }, [statusFilter, searchTerm, showToast]);

  useEffect(() => {
    fetchRequests(1);
  }, [fetchRequests]);

  // Open Details Modal
  const handleOpenDetails = (req) => {
    setSelectedReq(req);
    setAdminNotes(req.adminNotes || '');
    setEditingPersonIdx(null);
  };

  // Update Status (Approve or Reject)
  const handleUpdateStatus = async (status) => {
    if (!selectedReq) return;
    setActionLoading(true);
    try {
      await recommendationApi.adminUpdateStatus(selectedReq._id, {
        status,
        adminNotes
      });
      showToast(status === 'approved' ? 'تم قبول واعتماد الطلب بنجاح' : 'تم رفض الطلب بنجاح', 'success');
      setSelectedReq(null);
      fetchRequests(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'حدث خطأ أثناء تحديث حالة الطلب', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // Resolve Phone Conflict directly from modal
  const handleResolveConflictAction = async (action) => {
    if (!selectedReq) return;
    setActionLoading(true);
    try {
      await recommendationApi.resolveConflict(selectedReq._id, {
        action,
        notes: adminNotes
      });
      let msg = 'تم تنفيذ الإجراء بنجاح';
      if (action === 'approve_both') msg = 'تم قبول واعتماد الطلبين معاً للشركات';
      else if (action === 'reject_main_keep_recommendations') msg = 'تم استبعاد الرقم الأساسي وقبول الـ 10 ترشيحات للشركات';
      else if (action === 'reject_whole_listing') msg = 'تم رفض وإلغاء الطلب بالكامل';

      showToast(msg, 'success');
      setSelectedReq(null);
      fetchRequests(page);
    } catch (err) {
      showToast(err.response?.data?.message || 'حدث خطأ أثناء تنفيذ الإجراء', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="admin-page-shell">
      {/* Title */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#09090b', margin: '0 0 0.35rem' }}>
            {isRtl ? 'طلبات ترشيح الكوادر' : 'Candidate Recommendation Requests'}
          </h1>
          <p style={{ fontSize: '0.9rem', color: '#64748b', margin: 0 }}>
            {isRtl
              ? 'مراجعة وتدقيق واعتماد طلبات الترشيح الجماعية المقدمة عبر الرابط العام'
              : 'Review and approve public candidate nomination submissions'}
          </p>
        </div>

        <button
          onClick={() => fetchRequests(page)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            borderRadius: '8px',
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            color: '#334155',
            fontWeight: 700,
            fontSize: '0.875rem',
            cursor: 'pointer'
          }}
        >
          <RefreshCw size={15} className={loading ? 'spin' : ''} />
          {isRtl ? 'تحديث البيانات' : 'Refresh'}
        </button>
      </div>

      {/* KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
          gap: '1rem',
          marginBottom: '2rem'
        }}
      >
        <div
          onClick={() => setStatusFilter('')}
          style={{
            background: '#ffffff',
            borderRadius: '12px',
            padding: '1.25rem',
            border: statusFilter === '' ? '2px solid #09090b' : '1px solid #e2e8f0',
            cursor: 'pointer'
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>{isRtl ? 'إجمالي الطلبات' : 'Total Requests'}</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#09090b', marginTop: '0.25rem' }}>
            {statusCounts.total}
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('pending')}
          style={{
            background: '#ffffff',
            borderRadius: '12px',
            padding: '1.25rem',
            border: statusFilter === 'pending' ? '2px solid #f59e0b' : '1px solid #e2e8f0',
            cursor: 'pointer'
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#d97706', fontWeight: 600 }}>{isRtl ? 'قيد المراجعة' : 'Pending Review'}</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#d97706', marginTop: '0.25rem' }}>
            {statusCounts.pending}
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('approved')}
          style={{
            background: '#ffffff',
            borderRadius: '12px',
            padding: '1.25rem',
            border: statusFilter === 'approved' ? '2px solid #22c55e' : '1px solid #e2e8f0',
            cursor: 'pointer'
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#16a34a', fontWeight: 600 }}>{isRtl ? 'المعتمدة والمقبولة' : 'Approved'}</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#16a34a', marginTop: '0.25rem' }}>
            {statusCounts.approved}
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('rejected')}
          style={{
            background: '#ffffff',
            borderRadius: '12px',
            padding: '1.25rem',
            border: statusFilter === 'rejected' ? '2px solid #ef4444' : '1px solid #e2e8f0',
            cursor: 'pointer'
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#dc2626', fontWeight: 600 }}>{isRtl ? 'المرفوضة' : 'Rejected'}</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#dc2626', marginTop: '0.25rem' }}>
            {statusCounts.rejected}
          </div>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div
        style={{
          display: 'flex',
          gap: '1rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          alignItems: 'center'
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 240px', minWidth: 0 }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              top: '50%',
              [isRtl ? 'right' : 'left']: '12px',
              transform: 'translateY(-50%)',
              color: '#94a3b8'
            }}
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchRequests(1)}
            placeholder={isRtl ? 'بحث برقم الطلب (REC-...) أو اسم مقدم الطلب أو هاتفه...' : 'Search by request #, name, or phone...'}
            style={{
              width: '100%',
              padding: isRtl ? '0.65rem 2.25rem 0.65rem 1rem' : '0.65rem 1rem 0.65rem 2.25rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.9rem',
              outline: 'none',
              background: '#ffffff'
            }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            padding: '0.65rem 1rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            fontSize: '0.9rem',
            fontWeight: 600,
            color: '#334155'
          }}
        >
          <option value="">{isRtl ? 'جميع الحالات' : 'All Statuses'}</option>
          <option value="pending">{isRtl ? 'قيد المراجعة' : 'Pending'}</option>
          <option value="phone_duplicate_pending">{isRtl ? '⚠️ تضارب هاتف (24 ساعة)' : 'Phone Conflict (24h)'}</option>
          <option value="approved">{isRtl ? 'تم القبول والاعتماد' : 'Approved'}</option>
          <option value="partially_approved">{isRtl ? 'اعتماد الترشيحات فقط' : 'Recommendations Only'}</option>
          <option value="rejected">{isRtl ? 'مرفوض' : 'Rejected'}</option>
        </select>
      </div>

      {/* Requests Table */}
      {loading ? (
        <LoadingSpinner />
      ) : requests.length === 0 ? (
        <div
          style={{
            background: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '3.5rem 1rem',
            textAlign: 'center'
          }}
        >
          <Users size={40} style={{ color: '#cbd5e1', marginBottom: '1rem' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#475569', margin: '0 0 0.5rem' }}>
            {isRtl ? 'لا توجد طلبات ترشيح مطابقة' : 'No recommendation requests found'}
          </h3>
          <p style={{ fontSize: '0.875rem', color: '#94a3b8', margin: 0 }}>
            {isRtl ? 'ستظهر هنا كافة طلبات الترشيح فور تقديمها من الرابط العام.' : 'Requests will appear here once submitted.'}
          </p>
        </div>
      ) : (
        <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: isRtl ? 'right' : 'left' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>
                    {isRtl ? 'رقم الطلب' : 'Request #'}
                  </th>
                  <th style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>
                    {isRtl ? 'مقدم الطلب (الرئيسي)' : 'Primary Submitter'}
                  </th>
                  <th style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>
                    {isRtl ? 'الهاتف' : 'Phone'}
                  </th>
                  <th style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>
                    {isRtl ? 'الوظيفة' : 'Job Title'}
                  </th>
                  <th style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>
                    {isRtl ? 'تاريخ التقديم' : 'Date'}
                  </th>
                  <th style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', fontWeight: 800, color: '#475569' }}>
                    {isRtl ? 'الحالة' : 'Status'}
                  </th>
                  <th style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', fontWeight: 800, color: '#475569', textAlign: 'center' }}>
                    {isRtl ? 'الإجراءات' : 'Actions'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {requests.map((req) => {
                  const submitter = req.people?.[0] || {};

                  return (
                    <tr key={req._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 800, fontFamily: 'monospace', fontSize: '0.95rem' }}>
                        <div>{req.requestNumber}</div>
                        {(req.source === 'whatsapp_quick_apply' || req.isSingleApplication) && (
                          <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', background: '#dcfce7', color: '#166534', fontWeight: 800, display: 'inline-block', marginTop: '0.2rem' }}>
                            {isRtl ? '⚡ تقديم سريع (واتساب)' : 'Quick Apply'}
                          </span>
                        )}
                        {req.isChainLinked && (
                          <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', background: '#e0e7ff', color: '#4338ca', fontWeight: 800, display: 'inline-block', marginTop: '0.2rem' }}>
                            {isRtl ? '🔗 سلسلة ترشيح' : 'Referral Chain'}
                          </span>
                        )}
                        {req.hasPhoneConflict && (
                          <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', background: '#fef3c7', color: '#b45309', fontWeight: 800, display: 'inline-block', marginTop: '0.2rem' }}>
                            {isRtl ? '⚠️ تضارب هاتف' : 'Phone Conflict'}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#09090b' }}>
                        {submitter.fullName || '-'}
                      </td>
                      <td style={{ padding: '0.85rem 1rem', color: '#475569', direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }}>
                        {submitter.phone || '-'}
                      </td>
                      <td style={{ padding: '0.85rem 1rem', color: '#334155', fontWeight: 600 }}>
                        {submitter.jobTitleAr || submitter.jobTitle || '-'}
                      </td>
                      <td style={{ padding: '0.85rem 1rem', color: '#64748b', fontSize: '0.85rem' }}>
                        {req.createdAt ? new Date(req.createdAt).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US') : '-'}
                      </td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        {req.status === 'phone_duplicate_pending' && (
                          <span style={{ padding: '0.25rem 0.65rem', borderRadius: '6px', background: '#fef3c7', color: '#b45309', fontSize: '0.75rem', fontWeight: 800, border: '1px solid #fde68a' }}>
                            {isRtl ? '⚠️ تضارب هاتف (24 ساعة)' : 'Pending Conflict (24h)'}
                          </span>
                        )}
                        {req.status === 'pending' && (
                          <span style={{ padding: '0.25rem 0.65rem', borderRadius: '6px', background: '#fef3c7', color: '#92400e', fontSize: '0.75rem', fontWeight: 800 }}>
                            {isRtl ? 'قيد المراجعة' : 'Pending'}
                          </span>
                        )}
                        {req.status === 'approved' && (
                          <span style={{ padding: '0.25rem 0.65rem', borderRadius: '6px', background: '#dcfce7', color: '#16a34a', fontSize: '0.75rem', fontWeight: 800 }}>
                            {isRtl ? 'معتمد' : 'Approved'}
                          </span>
                        )}
                        {req.status === 'partially_approved' && (
                          <span style={{ padding: '0.25rem 0.65rem', borderRadius: '6px', background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', fontSize: '0.75rem', fontWeight: 800 }}>
                            {isRtl ? 'اعتماد الترشيحات فقط' : 'Recommendations Only'}
                          </span>
                        )}
                        {req.status === 'rejected' && (
                          <span style={{ padding: '0.25rem 0.65rem', borderRadius: '6px', background: '#fee2e2', color: '#dc2626', fontSize: '0.75rem', fontWeight: 800 }}>
                            {isRtl ? 'مرفوض' : 'Rejected'}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                        <button
                          onClick={() => handleOpenDetails(req)}
                          style={{
                            padding: '0.45rem 0.85rem',
                            borderRadius: '6px',
                            background: '#09090b',
                            color: '#ffffff',
                            border: 'none',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem'
                          }}
                        >
                          <Eye size={14} />
                          {isRtl ? `فحص الكوادر (${req.people?.length || 0})` : `Review Profiles (${req.people?.length || 0})`}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div style={{ padding: '1rem', borderTop: '1px solid #e2e8f0' }}>
              <Pagination currentPage={page} totalPages={totalPages} total={total} onPageChange={(p) => fetchRequests(p)} />
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* REVIEW DETAILS MODAL */}
      {/* ========================================================================= */}
      {selectedReq && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
          onClick={() => setSelectedReq(null)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              maxWidth: '850px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: 'clamp(1rem, 3.5vw, 2rem)',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
              position: 'relative'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid #f1f5f9' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>{isRtl ? 'فحص تفاصيل طلب الترشيح' : 'Review Recommendation Request'}</div>
                <div
                  dir="ltr"
                  style={{
                    fontSize: 'clamp(1.1rem, 3.5vw, 1.5rem)',
                    fontWeight: 900,
                    color: '#09090b',
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                    wordBreak: 'break-all',
                    overflowWrap: 'anywhere',
                    userSelect: 'all'
                  }}
                >
                  {selectedReq.requestNumber}
                </div>
              </div>

              <button
                onClick={() => setSelectedReq(null)}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '0.35rem' }}
              >
                <X size={22} />
              </button>
            </div>

            {/* Audit / Submitter Card */}
            <div style={{ background: '#f8fafc', padding: '1rem 1.25rem', borderRadius: '10px', marginBottom: '1.5rem', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{isRtl ? 'عنوان IP لمقدم الطلب' : 'Submitter IP'}</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>{selectedReq.submitterIp || '-'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{isRtl ? 'تاريخ التقديم' : 'Date Submitted'}</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>
                  {selectedReq.createdAt ? new Date(selectedReq.createdAt).toLocaleString(isRtl ? 'ar-EG' : 'en-US') : '-'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{isRtl ? 'الإقرار القانوني' : 'Legal Acknowledgment'}</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#16a34a' }}>
                  {selectedReq.legalAccepted ? (isRtl ? 'موافق ومُقر رسمياً ✓' : 'Accepted ✓') : '-'}
                </div>
              </div>
            </div>

            {/* Chain Linking Banner */}
            {selectedReq.isChainLinked && (
              <div
                style={{
                  background: '#eef2ff',
                  border: '1.5px solid #c7d2fe',
                  borderRadius: '10px',
                  padding: '1rem',
                  marginBottom: '1.5rem',
                  color: '#3730a3',
                  fontSize: '0.875rem',
                  lineHeight: 1.5
                }}
              >
                <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                  <span>🔗 ارتباط شبكي (سلسلة ترشيح متصلة)</span>
                </div>
                <div>
                  مقدم هذا الطلب كان مرشحاً موصى به سابقاً في الطلب <strong>[{selectedReq.chainParentRequestNumber}]</strong> بواسطة <strong>{selectedReq.chainParentSubmitterName || 'مقدم الطلب الأصلي'}</strong>، وقام الآن بالتسجيل كمرشح رئيسي بإضافة قائمته الخاصة المكونة من 10 ترشيحات.
                </div>
              </div>
            )}

            {/* Phone Conflict Banner */}
            {selectedReq.hasPhoneConflict && (
              <div
                style={{
                  background: '#fffbeb',
                  border: '1.5px solid #f59e0b',
                  borderRadius: '10px',
                  padding: '1rem',
                  marginBottom: '1.5rem',
                  color: '#92400e',
                  fontSize: '0.875rem',
                  lineHeight: 1.5
                }}
              >
                <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                  <AlertCircle size={18} style={{ color: '#d97706' }} />
                  <span>⚠️ تنبيه تضارب رقم هاتف (تسجيل نفس الرقم باسمين مختلفين)</span>
                </div>
                <div>
                  رقم الهاتف مسجل في طلب سابق <strong>[{selectedReq.phoneConflictDetails?.firstRequestNumber || 'طلب سابق'}]</strong> باسم <strong>({selectedReq.phoneConflictDetails?.firstSubmitterName || 'الاسم السابق'})</strong>.
                  الطلب الحالي قيد التدقيق الإداري ومطلوب من المستخدم المتابعة بعد 24 ساعة.
                </div>
              </div>
            )}

            {/* People List Table */}
            <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#09090b', marginBottom: '0.75rem' }}>
              {isRtl ? `قائمة الكوادر المرفقة في الطلب (${selectedReq.people?.length || 0} كادر):` : `Attached Candidates List (${selectedReq.people?.length || 0} Profiles):`}
            </h4>

            <div style={{ overflowX: 'auto', marginBottom: '1.5rem', border: '1px solid #e2e8f0', borderRadius: '10px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: isRtl ? 'right' : 'left' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '0.65rem 0.85rem', fontSize: '0.75rem', color: '#475569' }}>#</th>
                    <th style={{ padding: '0.65rem 0.85rem', fontSize: '0.75rem', color: '#475569' }}>{isRtl ? 'الاسم بالكامل' : 'Full Name'}</th>
                    <th style={{ padding: '0.65rem 0.85rem', fontSize: '0.75rem', color: '#475569' }}>{isRtl ? 'رقم الهاتف' : 'Phone'}</th>
                    <th style={{ padding: '0.65rem 0.85rem', fontSize: '0.75rem', color: '#475569' }}>{isRtl ? 'الوظيفة' : 'Job Title'}</th>
                    <th style={{ padding: '0.65rem 0.85rem', fontSize: '0.75rem', color: '#475569' }}>{isRtl ? 'الخبرة' : 'Career Level'}</th>
                    <th style={{ padding: '0.65rem 0.85rem', fontSize: '0.75rem', color: '#475569', textAlign: 'center' }}>{isRtl ? 'تعديل' : 'Edit'}</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedReq.people?.map((p, idx) => (
                    <React.Fragment key={p._id || idx}>
                    <tr
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        background: p.isPrimary ? '#f4f4f5' : '#ffffff'
                      }}
                    >
                      <td style={{ padding: '0.65rem 0.85rem', fontWeight: 800, fontSize: '0.8rem' }}>
                        {p.isPrimary ? (
                          <span style={{ padding: '0.15rem 0.45rem', borderRadius: '4px', background: '#09090b', color: '#ffffff', fontSize: '0.7rem' }}>
                            {isRtl ? 'مقدم الطلب' : 'Submitter'}
                          </span>
                        ) : (
                          idx
                        )}
                      </td>
                      <td style={{ padding: '0.65rem 0.85rem', fontWeight: 700, color: '#09090b', fontSize: '0.875rem' }}>
                        {p.fullName}
                      </td>
                      <td style={{ padding: '0.65rem 0.85rem', color: '#475569', fontSize: '0.875rem', direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }}>
                        <a href={`tel:${p.phone}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}>
                          {p.phone}
                        </a>
                      </td>
                      <td style={{ padding: '0.65rem 0.85rem', color: '#1e293b', fontSize: '0.85rem' }}>
                        {p.titles && p.titles.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                            {p.titles.map((t, tIdx) => (
                              <div key={tIdx} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                <span
                                  style={{
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    padding: '0.1rem 0.4rem',
                                    borderRadius: '4px',
                                    background: tIdx === 0 ? '#09090b' : tIdx === 1 ? '#dbeafe' : '#fef3c7',
                                    color: tIdx === 0 ? '#ffffff' : tIdx === 1 ? '#1e40af' : '#92400e'
                                  }}
                                >
                                  #{tIdx + 1}
                                </span>
                                <span style={{ fontWeight: 600 }}>{t.jobTitleAr || t.jobTitle || '-'}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span style={{ fontWeight: 600 }}>{p.jobTitleAr || p.jobTitle || '-'}</span>
                        )}
                      </td>
                      <td style={{ padding: '0.65rem 0.85rem', fontSize: '0.8rem', color: '#475569' }}>
                        {p.titles && p.titles.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                            {p.titles.map((t, tIdx) => (
                              <div key={tIdx} style={{ minHeight: '20px', display: 'flex', alignItems: 'center' }}>
                                <span>{t.careerLevel || '-'}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          p.careerLevel || '-'
                        )}
                      </td>
                      <td style={{ padding: '0.65rem 0.85rem', textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => editingPersonIdx === idx ? setEditingPersonIdx(null) : startEditPerson(p, idx)}
                          className="btn btn-sm btn-outline"
                          style={{ padding: '0.3rem 0.55rem', fontSize: '0.76rem', fontWeight: 700 }}
                          title={isRtl ? 'تعديل بيانات المرشح' : 'Edit person'}
                        >
                          <Edit size={13} />
                          {editingPersonIdx === idx ? (isRtl ? 'إغلاق' : 'Close') : (isRtl ? 'تعديل' : 'Edit')}
                        </button>
                      </td>
                    </tr>
                    {editingPersonIdx === idx && (
                      <tr style={{ background: '#fafafa', borderBottom: '2px solid #09090b' }}>
                        <td colSpan={6} style={{ padding: '1rem' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, marginBottom: '0.25rem' }}>{isRtl ? 'الاسم بالكامل' : 'Full Name'}</label>
                              <input
                                type="text"
                                className="form-control"
                                value={personForm.fullName}
                                onChange={(e) => setPersonForm(prev => ({ ...prev, fullName: e.target.value }))}
                              />
                            </div>
                            <div>
                              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, marginBottom: '0.25rem' }}>{isRtl ? 'رقم الهاتف' : 'Phone'}</label>
                              <input
                                type="text"
                                dir="ltr"
                                className="form-control"
                                value={personForm.phone}
                                onChange={(e) => setPersonForm(prev => ({ ...prev, phone: e.target.value }))}
                              />
                            </div>
                          </div>

                          <div style={{ marginBottom: '0.75rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                              <label style={{ fontSize: '0.76rem', fontWeight: 800 }}>{isRtl ? 'المسميات الوظيفية ومستوى الخبرة (حتى 3)' : 'Job Titles & Career Levels (up to 3)'}</label>
                              {personForm.titles.length < 3 && (
                                <button
                                  type="button"
                                  onClick={() => setPersonForm(prev => ({
                                    ...prev,
                                    titles: [...prev.titles, { jobId: '', careerLevel: CAREER_LEVELS[0] }]
                                  }))}
                                  className="btn btn-sm btn-outline"
                                  style={{ fontSize: '0.72rem', padding: '0.2rem 0.55rem' }}
                                >
                                  + {isRtl ? 'إضافة مسمى' : 'Add Title'}
                                </button>
                              )}
                            </div>

                            {personForm.titles.map((slot, sIdx) => (
                              <div key={sIdx} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr) auto', gap: '0.5rem', marginBottom: '0.45rem', alignItems: 'center' }}>
                                <select
                                  className="form-control"
                                  style={{ margin: 0, fontSize: '0.82rem' }}
                                  value={slot.jobId}
                                  onChange={(e) => setPersonForm(prev => ({
                                    ...prev,
                                    titles: prev.titles.map((t, i) => i === sIdx ? { ...t, jobId: e.target.value } : t)
                                  }))}
                                >
                                  <option value="">{isRtl ? 'اختر المسمى الوظيفي...' : 'Select job title...'}</option>
                                  {allJobs.map(j => (
                                    <option key={j._id} value={j._id}>{isRtl ? (j.nameAr || j.name) : (j.name || j.nameAr)}</option>
                                  ))}
                                </select>
                                <select
                                  className="form-control"
                                  style={{ margin: 0, fontSize: '0.82rem' }}
                                  value={slot.careerLevel}
                                  onChange={(e) => setPersonForm(prev => ({
                                    ...prev,
                                    titles: prev.titles.map((t, i) => i === sIdx ? { ...t, careerLevel: e.target.value } : t)
                                  }))}
                                >
                                  {CAREER_LEVELS.map(lvl => (
                                    <option key={lvl} value={lvl}>{lvl}</option>
                                  ))}
                                </select>
                                {personForm.titles.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => setPersonForm(prev => ({
                                      ...prev,
                                      titles: prev.titles.filter((_, i) => i !== sIdx)
                                    }))}
                                    className="btn btn-sm"
                                    style={{ background: '#fee2e2', color: '#dc2626', padding: '0.35rem' }}
                                  >
                                    <X size={14} />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>

                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button type="button" onClick={() => setEditingPersonIdx(null)} className="btn btn-sm btn-outline">
                              {isRtl ? 'إلغاء' : 'Cancel'}
                            </button>
                            <button type="button" disabled={savingPerson} onClick={handleSavePerson} className="btn btn-sm btn-primary" style={{ fontWeight: 800 }}>
                              <Save size={14} />
                              {savingPerson ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ التعديلات' : 'Save Changes')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Admin Notes */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.35rem' }}>
                {isRtl ? 'ملاحظات الإدارة (تظهر لمقدم الطلب عند الاستعلام):' : 'Admin Notes (visible to submitter):'}
              </label>
              <textarea
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder={isRtl ? 'أدخل ملاحظات أو سبب الرفض/الاعتماد إن وجد...' : 'Add notes or reasons...'}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.9rem',
                  outline: 'none',
                  resize: 'vertical'
                }}
              />
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setSelectedReq(null)}
                style={{
                  padding: '0.65rem 1.25rem',
                  borderRadius: '8px',
                  background: '#f1f5f9',
                  color: '#475569',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  cursor: 'pointer'
                }}
              >
                {isRtl ? 'إغلاق' : 'Close'}
              </button>

              {selectedReq.hasPhoneConflict ? (
                <>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleResolveConflictAction('reject_whole_listing')}
                    style={{
                      padding: '0.65rem 1.15rem',
                      borderRadius: '8px',
                      background: '#fee2e2',
                      color: '#dc2626',
                      border: '1px solid #fecaca',
                      fontWeight: 700,
                      fontSize: '0.825rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <XCircle size={16} />
                    {isRtl ? '3. رفض الطلب بالكامل' : 'Reject Whole Listing'}
                  </button>

                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleResolveConflictAction('reject_main_keep_recommendations')}
                    style={{
                      padding: '0.65rem 1.15rem',
                      borderRadius: '8px',
                      background: '#fef3c7',
                      color: '#b45309',
                      border: '1px solid #fde68a',
                      fontWeight: 700,
                      fontSize: '0.825rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <AlertCircle size={16} />
                    {isRtl ? '2. استبعاد الرقم وقبول الترشيحات' : 'Reject Main & Keep Recommendations'}
                  </button>

                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleResolveConflictAction('approve_both')}
                    style={{
                      padding: '0.65rem 1.25rem',
                      borderRadius: '8px',
                      background: '#16a34a',
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: 800,
                      fontSize: '0.825rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <CheckCircle2 size={16} />
                    {isRtl ? '1. قبول الطلبين معاً' : 'Approve Both Listings'}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleUpdateStatus('rejected')}
                    style={{
                      padding: '0.65rem 1.25rem',
                      borderRadius: '8px',
                      background: '#fee2e2',
                      color: '#dc2626',
                      border: 'none',
                      fontWeight: 700,
                      fontSize: '0.875rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <XCircle size={16} />
                    {isRtl ? 'رفض الطلب' : 'Reject Request'}
                  </button>

                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleUpdateStatus('approved')}
                    style={{
                      padding: '0.65rem 1.5rem',
                      borderRadius: '8px',
                      background: '#16a34a',
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: 800,
                      fontSize: '0.875rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <CheckCircle2 size={16} />
                    {isRtl ? 'قبول واعتماد الطلب' : 'Approve Request'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
