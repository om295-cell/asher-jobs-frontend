import React, { useEffect, useState, useMemo } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { adminApi } from '../../api/admin.api'
import {
  Layers,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Save,
  X,
  Search,
  RefreshCw
} from 'lucide-react'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import ConfirmModal from '../../components/modals/ConfirmModal'
import EmptyState from '../../components/ui/EmptyState'

export default function AdminCategories() {
  const { isRtl } = useLanguage()
  const { showToast } = useToast()

  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const stats = useMemo(() => {
    const active = categories.filter(c => c.isActive !== false).length
    return { total: categories.length, active, inactive: categories.length - active }
  }, [categories])

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase()
    return categories.filter(cat => {
      if (statusFilter === 'active' && cat.isActive === false) return false
      if (statusFilter === 'inactive' && cat.isActive !== false) return false
      if (!q) return true
      return (
        (cat.nameAr || '').toLowerCase().includes(q) ||
        (cat.name || '').toLowerCase().includes(q) ||
        (cat.description || '').toLowerCase().includes(q)
      )
    })
  }, [categories, search, statusFilter])

  // Create / Edit modal
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCat, setEditingCat] = useState(null)
  const [form, setForm] = useState({ name: '', nameAr: '', description: '', isActive: true, sortOrder: 0 })
  const [saving, setSaving] = useState(false)

  // Confirm delete modal
  const [confirmModal, setConfirmModal] = useState({ open: false, title: '', message: '', action: null })

  const loadCategories = () => {
    setLoading(true)
    adminApi.listCategories()
      .then(res => {
        const list = (res.data?.data || []).filter(c => c.name !== 'Uncategorized' && c.nameAr !== 'غير مصنف')
        setCategories(list)
      })
      .catch(err => showToast(err.response?.data?.message || 'Failed to load categories', 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadCategories()
  }, [])

  const handleOpenCreate = () => {
    setEditingCat(null)
    setForm({
      name: '',
      nameAr: '',
      description: '',
      isActive: true,
      sortOrder: categories.length + 1
    })
    setModalOpen(true)
  }

  const handleOpenEdit = (cat) => {
    setEditingCat(cat)
    setForm({
      name: cat.name || '',
      nameAr: cat.nameAr || '',
      description: cat.description || '',
      isActive: cat.isActive !== false,
      sortOrder: cat.sortOrder || 0
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.nameAr.trim()) {
      showToast(isRtl ? 'اسم القطاع بالعربية مطلوب' : 'Arabic category name is required', 'warning')
      return
    }

    try {
      setSaving(true)
      const payload = {
        name: form.name.trim() || form.nameAr.trim(),
        nameAr: form.nameAr.trim(),
        description: form.description.trim(),
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder) || 0
      }

      if (editingCat) {
        await adminApi.updateCategory(editingCat._id, payload)
        showToast(isRtl ? 'تم تحديث القطاع بنجاح' : 'Category updated', 'success')
      } else {
        await adminApi.createCategory(payload)
        showToast(isRtl ? 'تم إضافة القطاع بنجاح' : 'Category created', 'success')
      }
      setModalOpen(false)
      loadCategories()
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (cat) => {
    setConfirmModal({
      open: true,
      title: isRtl ? 'حذف القطاع الوظيفي' : 'Delete Job Category',
      message: isRtl
        ? `هل أنت متأكد من حذف قطاع "${cat.nameAr || cat.name}"؟`
        : `Delete category "${cat.nameAr || cat.name}"?`,
      confirmText: isRtl ? 'حذف' : 'Delete',
      danger: true,
      action: async () => {
        try {
          await adminApi.deleteCategory(cat._id)
          showToast(isRtl ? 'تم حذف القطاع' : 'Category deleted', 'success')
          loadCategories()
        } catch (err) {
          showToast(err.response?.data?.message || 'Delete failed', 'error')
        }
      }
    })
  }

  return (
    <div style={{ background: 'var(--bg-page)', minHeight: '85vh' }}>
      <div className="admin-page-shell">
        {/* Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <h1 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.625rem)', fontWeight: 900, color: 'var(--slate-900)', letterSpacing: '-0.02em' }}>
              {isRtl ? 'القطاعات والتخصصات الوظيفية' : 'Job Sectors & Categories'}
            </h1>
            <p style={{ color: 'var(--slate-500)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
              {isRtl ? 'تصنيف المهن لتسهيل الفلترة والبحث للمصانع والباحثين عن عمل' : 'Classify jobs to ease employer search in 10th of Ramadan'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={loadCategories}
              className="btn btn-outline"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, padding: '0.55rem 0.9rem', borderRadius: '10px', background: '#fff' }}
            >
              <RefreshCw size={15} className={loading ? 'spin' : ''} />
              {isRtl ? 'تحديث' : 'Refresh'}
            </button>
            <button onClick={handleOpenCreate} className="btn btn-primary" style={{ fontWeight: 800, borderRadius: '10px' }}>
              <Plus size={18} />
              {isRtl ? 'إضافة قطاع جديد' : 'New Category'}
            </button>
          </div>
        </div>

        {/* Summary + Search Bar */}
        <div className="card" style={{ padding: '0.85rem 1rem', marginBottom: '1.15rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 420 }}>
            <Search size={16} style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [isRtl ? 'right' : 'left']: '0.75rem', color: '#71717a', pointerEvents: 'none' }} />
            <input
              type="text"
              className="form-control"
              style={{ [isRtl ? 'paddingRight' : 'paddingLeft']: '2.25rem', margin: 0 }}
              placeholder={isRtl ? 'ابحث في القطاعات بالعربي أو الإنجليزي...' : 'Search categories...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: isRtl ? `الكل (${stats.total})` : `All (${stats.total})` },
              { id: 'active', label: isRtl ? `مفعّل (${stats.active})` : `Active (${stats.active})` },
              { id: 'inactive', label: isRtl ? `معطّل (${stats.inactive})` : `Inactive (${stats.inactive})` }
            ].map(pill => {
              const active = statusFilter === pill.id
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  style={{
                    padding: '0.38rem 0.8rem',
                    borderRadius: '999px',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    border: active ? '1.5px solid #000' : '1px solid #d4d4d8',
                    background: active ? '#000' : '#fff',
                    color: active ? '#fff' : '#3f3f46',
                    cursor: 'pointer'
                  }}
                >
                  {pill.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Categories Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: '3rem' }}>
              <LoadingSpinner />
            </div>
          ) : filteredCategories.length === 0 ? (
            <EmptyState
              icon={Layers}
              title={isRtl ? 'لا توجد قطاعات مطابقة' : 'No matching categories'}
              description={search || statusFilter !== 'all' ? (isRtl ? 'جرب تغيير نص البحث أو الفلتر.' : 'Try adjusting your search or filter.') : (isRtl ? 'اضغط على زر "إضافة قطاع جديد" للبدء.' : 'Click "New Category" to add one.')}
            />
          ) : (
            <div className="table-responsive">
              <table className="data-table" style={{ width: '100%', minWidth: '600px', borderCollapse: 'collapse', textAlign: isRtl ? 'right' : 'left', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ background: 'var(--slate-50)', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-600)' }}>
                      {isRtl ? 'القطاع (عربي)' : 'Category (Arabic)'}
                    </th>
                    <th style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-600)' }}>
                      {isRtl ? 'القطاع (إنجليزي)' : 'Category (English)'}
                    </th>
                    <th style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-600)' }}>
                      {isRtl ? 'الوصف' : 'Description'}
                    </th>
                    <th style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-600)' }}>
                      {isRtl ? 'الحالة' : 'Status'}
                    </th>
                    <th style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-600)', textAlign: 'center' }}>
                      {isRtl ? 'الإجراءات' : 'Actions'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.map((cat) => (
                    <tr key={cat._id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.875rem 1rem', fontWeight: 700, color: 'var(--slate-900)' }}>
                        {cat.nameAr}
                      </td>

                      <td style={{ padding: '0.875rem 1rem', color: 'var(--slate-700)' }}>
                        {cat.name}
                      </td>

                      <td style={{ padding: '0.875rem 1rem', color: 'var(--slate-500)', fontSize: '0.8125rem' }}>
                        {cat.description || '—'}
                      </td>

                      <td style={{ padding: '0.875rem 1rem' }}>
                        {cat.isActive !== false ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--emerald)', fontWeight: 700, fontSize: '0.8125rem' }}>
                            <CheckCircle size={14} />
                            {isRtl ? 'مفعّل' : 'Active'}
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--slate-400)', fontWeight: 700, fontSize: '0.8125rem' }}>
                            <XCircle size={14} />
                            {isRtl ? 'معطّل' : 'Inactive'}
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '0.875rem 1rem', textAlign: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.375rem' }}>
                          <button
                            onClick={() => handleOpenEdit(cat)}
                            className="btn"
                            style={{ padding: '0.35rem', background: 'var(--slate-100)', color: 'var(--slate-700)' }}
                            title={isRtl ? 'تعديل' : 'Edit'}
                          >
                            <Edit size={15} />
                          </button>

                          <button
                            onClick={() => handleDelete(cat)}
                            className="btn"
                            style={{ padding: '0.35rem', background: 'var(--rose-light)', color: 'var(--rose)' }}
                            title={isRtl ? 'حذف' : 'Delete'}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card card-responsive modal-content" style={{ maxWidth: 480, width: '100%', padding: 'clamp(1.25rem, 4vw, 1.75rem)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--slate-900)', margin: 0 }}>
                {editingCat ? (isRtl ? 'تعديل القطاع' : 'Edit Category') : (isRtl ? 'إضافة قطاع جديد' : 'New Category')}
              </h2>
              <button onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--slate-400)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">{isRtl ? 'اسم القطاع بالعربية *' : 'Category Name (Arabic) *'}</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder={isRtl ? 'مثال: فنيين وتشغيل خطوط إنتاج' : 'e.g. Technicians & Operators'}
                  value={form.nameAr}
                  onChange={(e) => setForm(prev => ({ ...prev, nameAr: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isRtl ? 'اسم القطاع بالإنجليزية' : 'Category Name (English)'}</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Technicians & Production"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isRtl ? 'الوصف' : 'Description'}</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1.5rem', padding: '0.75rem 0.9rem', background: '#fafafa', borderRadius: '10px', border: '1px solid #e4e4e7' }}>
                <label htmlFor="isActiveCat" style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--slate-800)', cursor: 'pointer' }}>
                  {isRtl ? 'مفعّل ويظهر في خيارات التسجيل والبحث' : 'Active and available in filters'}
                </label>
                <label className="admin-switch">
                  <input
                    type="checkbox"
                    id="isActiveCat"
                    checked={form.isActive}
                    onChange={(e) => setForm(prev => ({ ...prev, isActive: e.target.checked }))}
                  />
                  <span className="admin-switch-track" />
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="btn"
                  style={{ background: 'var(--slate-100)', color: 'var(--slate-700)' }}
                  onClick={() => setModalOpen(false)}
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary" style={{ fontWeight: 600 }}>
                  <Save size={16} />
                  {isRtl ? (saving ? 'جاري الحفظ...' : 'حفظ') : (saving ? 'Saving...' : 'Save')}
                </button>
              </div>
            </form>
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
