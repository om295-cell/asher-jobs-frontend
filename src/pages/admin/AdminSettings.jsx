import React, { useEffect, useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { useToast } from '../../context/ToastContext'
import { adminApi } from '../../api/admin.api'
import {
  Settings,
  Shield,
  Save,
  Phone,
  Database,
  CheckCircle2
} from 'lucide-react'
import LoadingSpinner from '../../components/ui/LoadingSpinner'
import { useSubmitThrottle } from '../../hooks/useSubmitThrottle'

export default function AdminSettings() {
  const { isRtl } = useLanguage()
  const { showToast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const { isLockedOut, countdown, recordFailure, recordSuccess } = useSubmitThrottle({ maxAttempts: 5, baseSecs: 30 })
  const [settings, setSettings] = useState({
    supportPhone: '01012345678',
    supportEmail: 'support@asherjobs.com',
    cityTarget: 'العاشر من رمضان',
    requireCompanyVerification: true,
    allowCandidateRegistration: true,
    starterSearchLimit: 50,
    starterExportLimit: 10
  })

  useEffect(() => {
    adminApi.getSettings()
      .then(res => {
        const list = res.data?.data || []
        const mapped = {}
        list.forEach(item => {
          mapped[item.key] = item.value
        })
        if (Object.keys(mapped).length > 0) {
          setSettings(prev => ({ ...prev, ...mapped }))
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }))
    setIsDirty(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (isLockedOut) {
      showToast(isRtl ? `محاولات كثيرة. انتظر ${countdown} ثانية.` : `Too many attempts. Wait ${countdown}s.`, 'error')
      return
    }
    try {
      setSaving(true)
      const promises = Object.entries(settings).map(([k, v]) =>
        adminApi.updateSetting(k, v, `Setting for ${k}`)
      )
      await Promise.all(promises)
      recordSuccess()
      setIsDirty(false)
      showToast(isRtl ? 'تم حفظ إعدادات النظام بنجاح' : 'System settings saved', 'success')
    } catch (err) {
      recordFailure()
      showToast(err.response?.data?.message || 'Save failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div style={{ background: 'var(--bg-page)', minHeight: '85vh' }}>
      <div className="admin-page-shell" style={{ maxWidth: 880 }}>
        {/* Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', marginBottom: '1.75rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.3rem' }}>
              <Settings size={17} color="#000" />
              <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--slate-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isRtl ? 'إعدادات المنصة العامة' : 'System Configuration'}
              </span>
            </div>
            <h1 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.625rem)', fontWeight: 900, color: 'var(--slate-900)', letterSpacing: '-0.02em' }}>
              {isRtl ? 'إعدادات عاشر جوبز' : 'Asher Jobs Platform Settings'}
            </h1>
          </div>
          {isDirty ? (
            <span style={{ fontSize: '0.78rem', fontWeight: 800, padding: '0.3rem 0.7rem', borderRadius: '999px', background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}>
              {isRtl ? 'توجد تغييرات غير محفوظة' : 'Unsaved changes'}
            </span>
          ) : (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.78rem', fontWeight: 800, padding: '0.3rem 0.7rem', borderRadius: '999px', background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0' }}>
              <CheckCircle2 size={13} />
              {isRtl ? 'محفوظ' : 'Saved'}
            </span>
          )}
        </div>

        <form onSubmit={handleSave}>
          {/* Security & Access Controls */}
          <div className="card card-responsive" style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
              <span style={{ width: 34, height: 34, borderRadius: '9px', background: '#f4f4f5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <Shield size={17} color="#000" />
              </span>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--slate-900)', margin: 0 }}>
                {isRtl ? 'سياسات الأمان واعتماد الحسابات' : 'Security & Access Policies'}
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--slate-800)' }}>
                    {isRtl ? 'مراجعة واعتماد الشركات يدوياً' : 'Mandatory Manual Company Approval'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--slate-500)', marginTop: '0.15rem' }}>
                    {isRtl ? 'إلزام الشركات بانتظار موافقة الإدارة قبل تصفح المرشحين' : 'Companies cannot search candidates until verified by admin'}
                  </div>
                </div>
                <label className="admin-switch" aria-label={isRtl ? 'مراجعة واعتماد الشركات يدوياً' : 'Mandatory Manual Company Approval'}>
                  <input
                    type="checkbox"
                    checked={settings.requireCompanyVerification !== false}
                    onChange={(e) => handleChange('requireCompanyVerification', e.target.checked)}
                  />
                  <span className="admin-switch-track" />
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--slate-800)' }}>
                    {isRtl ? 'السماح بتسجيل الباحثين عن عمل' : 'Allow Candidate Self-Registration'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--slate-500)', marginTop: '0.15rem' }}>
                    {isRtl ? 'إتاحة استمارة التسجيل العامة للمرشحين بالمدينة' : 'Open public registration form for job seekers'}
                  </div>
                </div>
                <label className="admin-switch" aria-label={isRtl ? 'السماح بتسجيل الباحثين عن عمل' : 'Allow Candidate Self-Registration'}>
                  <input
                    type="checkbox"
                    checked={settings.allowCandidateRegistration !== false}
                    onChange={(e) => handleChange('allowCandidateRegistration', e.target.checked)}
                  />
                  <span className="admin-switch-track" />
                </label>
              </div>
            </div>
          </div>

          {/* Contact & Support Channels */}
          <div className="card card-responsive" style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
              <span style={{ width: 34, height: 34, borderRadius: '9px', background: '#f4f4f5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <Phone size={17} color="#000" />
              </span>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--slate-900)', margin: 0 }}>
                {isRtl ? 'قنوات الدعم الفني والتواصل' : 'Support Channels'}
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">{isRtl ? 'رقم هاتف / واتساب الدعم' : 'Support Phone / WhatsApp'}</label>
                <input
                  type="text"
                  className="form-control"
                  value={settings.supportPhone || ''}
                  onChange={(e) => handleChange('supportPhone', e.target.value)}
                  dir="ltr"
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isRtl ? 'البريد الإلكتروني للإدارة' : 'Support Email'}</label>
                <input
                  type="email"
                  className="form-control"
                  value={settings.supportEmail || ''}
                  onChange={(e) => handleChange('supportEmail', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isRtl ? 'المدينة المستهدفة' : 'Target Region / City'}</label>
                <input
                  type="text"
                  className="form-control"
                  value={settings.cityTarget || ''}
                  onChange={(e) => handleChange('cityTarget', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Default Quotas for New Companies */}
          <div className="card card-responsive" style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
              <span style={{ width: 34, height: 34, borderRadius: '9px', background: '#f4f4f5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <Database size={17} color="#000" />
              </span>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--slate-900)', margin: 0 }}>
                {isRtl ? 'الحصة الافتراضية للشركات الجديدة' : 'Default Quotas for New Companies'}
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">{isRtl ? 'حد عمليات البحث الأولي' : 'Starter Search Limit'}</label>
                <input
                  type="number"
                  className="form-control"
                  value={settings.starterSearchLimit || 50}
                  onChange={(e) => handleChange('starterSearchLimit', parseInt(e.target.value, 10) || 0)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isRtl ? 'حد تصدير السير الذاتية (CSV)' : 'Starter Export Limit'}</label>
                <input
                  type="number"
                  className="form-control"
                  value={settings.starterExportLimit || 10}
                  onChange={(e) => handleChange('starterExportLimit', parseInt(e.target.value, 10) || 0)}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', padding: '0.9rem 1.1rem', background: '#fff', border: '1px solid #e4e4e7', borderRadius: '12px' }}>
            <span style={{ fontSize: '0.82rem', color: '#71717a', fontWeight: 600 }}>
              {isDirty
                ? (isRtl ? 'اضغط حفظ لتطبيق التغييرات فوراً على المنصة.' : 'Click Save to apply changes immediately.')
                : (isRtl ? 'جميع الإعدادات محدثة ومطبقة.' : 'All settings are up to date.')}
            </span>
            <button
              type="submit"
              disabled={saving || isLockedOut}
              className="btn btn-primary"
              style={{ padding: '0.7rem 1.75rem', fontWeight: 800, fontSize: '0.9rem', borderRadius: '10px' }}
            >
              <Save size={17} />
              {isLockedOut ? (isRtl ? `انتظر ${countdown} ثانية` : `Wait ${countdown}s`) : isRtl ? (saving ? 'جاري الحفظ...' : 'حفظ الإعدادات') : (saving ? 'Saving...' : 'Save Settings')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
