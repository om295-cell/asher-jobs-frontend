import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { Activity, RefreshCw, Search } from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { adminApi } from '../../api/admin.api'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import Pagination from '../../components/ui/Pagination'
import EmptyState from '../../components/ui/EmptyState'

function formatMetadataPills(metadata) {
  if (!metadata || typeof metadata !== 'object') return null
  const entries = Object.entries(metadata).filter(([, v]) => v !== null && v !== undefined && v !== '')
  if (entries.length === 0) return null
  return entries.slice(0, 4).map(([key, val]) => {
    const displayVal = typeof val === 'object' ? JSON.stringify(val).slice(0, 40) : String(val).slice(0, 40)
    return { key, val: displayVal }
  })
}

export default function AdminActivity() {
  const { isRtl } = useLanguage()
  const { showToast } = useToast()

  const [logs, setLogs] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  const [roleFilter, setRoleFilter] = useState('')
  const [searchTerm, setSearchTerm] = useState('')

  const fetchLogs = useCallback((targetPage = 1) => {
    setLoading(true)
    const params = { page: targetPage, limit: 25 }
    if (roleFilter) params.actorRole = roleFilter

    adminApi.listActivity(params)
      .then((res) => {
        setLogs(res.data?.data || [])
        setTotal(res.data?.pagination?.total || 0)
        setTotalPages(res.data?.pagination?.totalPages || res.data?.pagination?.pages || 1)
        setPage(targetPage)
      })
      .catch((err) => {
        showToast(err.response?.data?.message || (isRtl ? 'فشل تحميل سجل النشاط' : 'Failed to load activity logs'), 'error')
      })
      .finally(() => setLoading(false))
  }, [isRtl, roleFilter, showToast])

  useEffect(() => {
    fetchLogs(1)
  }, [fetchLogs])

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    if (!q) return logs
    return logs.filter((log) => {
      const action = (log.action || '').toLowerCase()
      const entity = (log.entityType || '').toLowerCase()
      const role = (log.actorRole || '').toLowerCase()
      const meta = log.metadata ? JSON.stringify(log.metadata).toLowerCase() : ''
      return action.includes(q) || entity.includes(q) || role.includes(q) || meta.includes(q)
    })
  }, [logs, searchTerm])

  return (
    <div style={{ padding: 'clamp(1.25rem, 2.5vw, 2rem) clamp(1rem, 2.5vw, 1.75rem) 3rem', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: 'clamp(1.3rem, 3vw, 1.65rem)', fontWeight: 900, color: '#000000', margin: 0 }}>
              {isRtl ? 'سجل النشاط والأمان (Audit Log)' : 'Security & Activity Audit Log'}
            </h1>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '0.18rem 0.6rem', borderRadius: '999px', background: '#f4f4f5', border: '1px solid #e4e4e7' }}>
              {total.toLocaleString()} {isRtl ? 'حدث' : 'events'}
            </span>
          </div>
          <p style={{ color: '#52525b', fontSize: '0.88rem', margin: '0.25rem 0 0' }}>
            {isRtl ? 'سجل العمليات الإدارية وعمليات البحث وتفاعلات الشركات بالمنصة' : 'Track admin actions, employer searches, and platform events'}
          </p>
        </div>

        <button type="button" onClick={() => fetchLogs(page)} className="btn btn-outline btn-sm" style={{ fontWeight: 700 }}>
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
            placeholder={isRtl ? 'ابحث بنوع الحدث أو الكيان أو التفاصيل...' : 'Filter by action, entity, or details...'}
            style={{ minHeight: 39, padding: isRtl ? '0.45rem 2.1rem 0.45rem 0.75rem' : '0.45rem 0.75rem 0.45rem 2.1rem' }}
          />
        </div>

        <select
          className="form-control"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          style={{ width: 'auto', minWidth: 185, minHeight: 39, fontWeight: 600 }}
        >
          <option value="">{isRtl ? 'جميع الفئات' : 'All Roles'}</option>
          <option value="admin">{isRtl ? 'الإدارة فقط (Admin)' : 'Admin Only'}</option>
          <option value="company">{isRtl ? 'الشركات (Company)' : 'Companies Only'}</option>
          <option value="candidate">{isRtl ? 'المرشحون (Candidate)' : 'Candidates Only'}</option>
        </select>
      </div>

      {/* Logs Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: '14px' }}>
        {loading ? (
          <div style={{ padding: '3.5rem' }}><LoadingSpinner /></div>
        ) : filteredLogs.length === 0 ? (
          <EmptyState
            icon={Activity}
            title={isRtl ? 'لا يوجد سجل نشاط مطابق' : 'No activity logs found'}
            description={isRtl ? 'العمليات والتفاعلات الجديدة ستظهر هنا تلقائياً.' : 'New platform events will be recorded here.'}
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table" style={{ width: '100%', minWidth: '760px', borderCollapse: 'collapse', textAlign: isRtl ? 'right' : 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: '#f4f4f5', borderBottom: '1px solid #e4e4e7' }}>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#3f3f46' }}>{isRtl ? 'الوقت والتاريخ' : 'Timestamp'}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#3f3f46' }}>{isRtl ? 'الدور' : 'Role'}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#3f3f46' }}>{isRtl ? 'الحدث / الإجراء' : 'Action'}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#3f3f46' }}>{isRtl ? 'الكيان' : 'Entity'}</th>
                  <th style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#3f3f46' }}>{isRtl ? 'التفاصيل' : 'Details'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => {
                  const roleStyle =
                    log.actorRole === 'admin'
                      ? { bg: '#000000', color: '#ffffff' }
                      : log.actorRole === 'company'
                      ? { bg: '#eff6ff', color: '#1d4ed8' }
                      : { bg: '#f4f4f5', color: '#3f3f46' }
                  const pills = formatMetadataPills(log.metadata)

                  return (
                    <tr key={log._id} style={{ borderBottom: '1px solid #f4f4f5' }}>
                      <td style={{ padding: '0.8rem 1rem', color: '#52525b', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {new Date(log.createdAt).toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                      </td>

                      <td style={{ padding: '0.8rem 1rem' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.18rem 0.55rem', borderRadius: '999px', background: roleStyle.bg, color: roleStyle.color }}>
                          {log.actorRole}
                        </span>
                      </td>

                      <td style={{ padding: '0.8rem 1rem', fontWeight: 800, color: '#09090b', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                        {log.action}
                      </td>

                      <td style={{ padding: '0.8rem 1rem', fontWeight: 600, color: '#3f3f46' }}>
                        {log.entityType || '—'}
                      </td>

                      <td style={{ padding: '0.8rem 1rem' }}>
                        {pills ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                            {pills.map((p) => (
                              <span
                                key={p.key}
                                style={{
                                  fontSize: '0.72rem',
                                  background: '#f4f4f5',
                                  border: '1px solid #e4e4e7',
                                  borderRadius: '5px',
                                  padding: '0.12rem 0.42rem',
                                  color: '#27272a',
                                  maxWidth: 220,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap'
                                }}
                                title={`${p.key}: ${p.val}`}
                              >
                                <strong>{p.key}:</strong> {p.val}
                              </span>
                            ))}
                          </div>
                        ) : '—'}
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
            <Pagination currentPage={page} totalPages={totalPages} total={total} onPageChange={(p) => fetchLogs(p)} />
          </div>
        )}
      </div>
    </div>
  )
}
