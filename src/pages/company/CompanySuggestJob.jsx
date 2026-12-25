import React, { useEffect, useState, useCallback } from 'react'
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Send,
  Star,
  XCircle
} from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import { companyApi } from '../../api/company.api'
import { jobsApi } from '../../api/jobs.api'
import { sanitizePlainText } from '../../utils/sanitize'
import LoadingSpinner from '../../components/ui/LoadingSpinner'

export default function CompanySuggestJob() {
  const { isRtl } = useLanguage()
  const { showToast } = useToast()
  const { profile } = useAuth()

  const [categories, setCategories] = useState([])
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({ proposedTitle: '', category: '', notes: '' })

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [catRes, histRes] = await Promise.allSettled([
        jobsApi.getCategories(),
        companyApi.getMyJobSuggestions()
      ])
      if (catRes.status === 'fulfilled') {
        setCategories(catRes.value?.data?.data || [])
      }
      if (histRes.status === 'fulfilled') {
        setHistory(histRes.value?.data?.data || [])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const cleanTitle = sanitizePlainText(form.proposedTitle, 120)
    if (cleanTitle.length < 2) {
      showToast(isRtl ? 'يرجى إدخال المسمى الوظيفي المقترح.' : 'Please enter the proposed job title.', 'error')
      return
    }
    setSubmitting(true)
    try {
      await companyApi.suggestJob({
        proposedTitle: cleanTitle,
        category: sanitizePlainText(form.category, 100),
        notes: sanitizePlainText(form.notes, 400)
      })
      showToast(
        isRtl
          ? 'تم إرسال اقتراحك بنجاح بأولوية قصوى للمشتركين!'
          : 'Your suggestion has been submitted with subscriber priority!',
        'success'
      )
      setForm({ proposedTitle: '', category: '', notes: '' })
      await loadData()
    } catch (err) {
      showToast(err.response?.data?.message || (isRtl ? 'تعذر إرسال الاقتراح.' : 'Failed to submit suggestion.'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ padding: 'clamp(1.5rem, 4vw, 2.5rem) 1rem 4rem', background: 'var(--bg-page)', minHeight: '80vh' }} dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="container" style={{ maxWidth: 820 }}>
        {/* Subscriber Priority Banner */}
        <div
          style={{
            background: '#000000',
            color: '#ffffff',
            borderRadius: '16px',
            padding: 'clamp(1.25rem, 3vw, 1.75rem)',
            marginBottom: '1.5rem',
            border: '2px solid #000000'
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#ffffff',
              color: '#000000',
              fontSize: '0.74rem',
              fontWeight: 900,
              padding: '0.25rem 0.7rem',
              borderRadius: '999px',
              marginBottom: '0.75rem'
            }}
          >
            <Star size={13} fill="#000000" />
            <span>
              {isRtl ? 'أولوية قصوى للمشتركين' : 'High Subscriber Priority'}
              {profile?.subscriptionPlan ? ` · ${profile.subscriptionPlan}` : ''}
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.3rem, 3vw, 1.65rem)', fontWeight: 900, margin: '0 0 0.45rem' }}>
            {isRtl ? 'اقترح إضافة مسمى وظيفي جديد لقاعدة البيانات' : 'Suggest a New Job Title'}
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#d4d4d8', lineHeight: 1.65 }}>
            {isRtl
              ? 'بصفتك مشتركاً نشطاً في عاشر جوبز، فإن اقتراحاتك لإضافة مسميات وظيفية جديدة تحظى بأولوية في المراجعة والتنفيذ قبل طلبات الزوار غير المشتركين من الصفحة الرئيسية.'
              : 'As an active Asher Jobs subscriber, your job-title suggestions receive priority review and approval ahead of non-subscribed visitor requests from the home page.'}
          </p>
        </div>

        {/* Submission Form */}
        <form onSubmit={handleSubmit} className="card card-responsive" style={{ marginBottom: '1.75rem' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 800, margin: '0 0 1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Briefcase size={18} />
            <span>{isRtl ? 'تفاصيل المسمى الوظيفي المقترح' : 'Proposed Job Title Details'}</span>
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '1rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">{isRtl ? 'المسمى الوظيفي المقترح *' : 'Proposed Job Title *'}</label>
              <input
                type="text"
                className="form-control"
                required
                minLength={2}
                maxLength={120}
                placeholder={isRtl ? 'مثال: فني تشغيل ليزر، مهندس سلامة وصحة مهنية...' : 'e.g. Laser Operator, HSE Engineer...'}
                value={form.proposedTitle}
                onChange={(e) => setForm((prev) => ({ ...prev, proposedTitle: e.target.value }))}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">{isRtl ? 'القطاع الوظيفي (اختياري)' : 'Category (optional)'}</label>
              <select
                className="form-control"
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              >
                <option value="">{isRtl ? 'اختر القطاع...' : 'Select category...'}</option>
                {categories.map((cat) => {
                  const label = isRtl ? (cat.nameAr || cat.name) : (cat.name || cat.nameAr)
                  return (
                    <option key={cat._id} value={label}>{label}</option>
                  )
                })}
              </select>
            </div>
          </div>

          <div className="form-group" style={{ marginTop: '1rem' }}>
            <label className="form-label">{isRtl ? 'ملاحظات أو وصف مختصر (اختياري)' : 'Notes / Details (optional)'}</label>
            <textarea
              className="form-control"
              rows={3}
              maxLength={400}
              placeholder={isRtl ? 'اكتب أي تفاصيل تساعدنا في إضافة المسمى وتجميع المرشحين المناسبين...' : 'Any extra details to help us add this role...'}
              value={form.notes}
              onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.85rem', fontSize: '0.95rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          >
            <Send size={16} />
            <span>
              {submitting
                ? (isRtl ? 'جاري الإرسال...' : 'Submitting...')
                : (isRtl ? 'إرسال الاقتراح (أولوية مشترِك)' : 'Submit Priority Suggestion')}
            </span>
          </button>
        </form>

        {/* Company Suggestion History */}
        <div className="card card-responsive">
          <h2 style={{ fontSize: '1.02rem', fontWeight: 800, margin: '0 0 1rem' }}>
            {isRtl ? 'سجل اقتراحات شركتك' : 'Your Submitted Suggestions'}
          </h2>

          {loading ? (
            <div style={{ padding: '2rem', display: 'flex', justifyContent: 'center' }}>
              <LoadingSpinner />
            </div>
          ) : history.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--slate-500)', fontSize: '0.9rem' }}>
              {isRtl ? 'لم تقم بإرسال أي اقتراحات بعد.' : 'No suggestions submitted yet.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {history.map((item) => (
                <div
                  key={item._id}
                  style={{
                    border: '1.5px solid #e4e4e7',
                    borderRadius: '12px',
                    padding: '0.95rem 1.1rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    background: '#fafafa'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.95rem', color: '#09090b' }}>{item.proposedTitle}</span>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.14rem 0.5rem', borderRadius: '999px', background: '#000', color: '#fff', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <Star size={10} fill="#fff" /> {isRtl ? 'أولوية مشترِك' : 'Priority'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#52525b', marginTop: '0.25rem' }}>
                      {item.category ? `${item.category} · ` : ''}
                      <span dir="ltr">{item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-CA') : ''}</span>
                    </div>
                    {item.notes && (
                      <div style={{ fontSize: '0.8rem', color: '#3f3f46', marginTop: '0.3rem' }}>{item.notes}</div>
                    )}
                  </div>

                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      padding: '0.25rem 0.65rem',
                      borderRadius: '999px',
                      background: item.status === 'Approved' ? '#dcfce7' : item.status === 'Rejected' ? '#fee2e2' : '#fef3c7',
                      color: item.status === 'Approved' ? '#166534' : item.status === 'Rejected' ? '#991b1b' : '#92400e'
                    }}
                  >
                    {item.status === 'Approved' && <CheckCircle2 size={13} />}
                    {item.status === 'Rejected' && <XCircle size={13} />}
                    {item.status === 'Pending' && <Clock size={13} />}
                    <span>
                      {item.status === 'Approved'
                        ? (isRtl ? 'تمت الموافقة والإضافة' : 'Approved')
                        : item.status === 'Rejected'
                        ? (isRtl ? 'مرفوض' : 'Rejected')
                        : (isRtl ? 'قيد المراجعة (أولوية)' : 'Pending (Priority)')}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
