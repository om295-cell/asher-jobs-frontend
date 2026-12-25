import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, CheckCircle2, MessageCircle, Send, Star } from 'lucide-react'
import { jobsApi } from '../../api/jobs.api'
import { sanitizePlainText, sanitizePhoneInput } from '../../utils/sanitize'

/**
 * Public Homepage Job-Title Addition Request Section (Strict Black & White UI)
 * No login required — visitor enters WhatsApp number + suggested job title.
 * Clearly notes that subscribed companies receive priority review inside the system.
 */
export default function PublicJobRequestSection({ isRtl = true }) {
  const [proposedTitle, setProposedTitle] = useState('')
  const [whatsappPhone, setWhatsappPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submittedTitle, setSubmittedTitle] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const title = sanitizePlainText(proposedTitle, 120)
    const phone = sanitizePhoneInput(whatsappPhone, 20)

    if (title.length < 2) {
      setError(isRtl ? 'يرجى كتابة المسمى الوظيفي المطلوب.' : 'Please enter the requested job title.')
      return
    }
    if (!phone) {
      setError(isRtl ? 'يرجى إدخال رقم الواتساب الخاص بك.' : 'Please enter your WhatsApp number.')
      return
    }

    setSubmitting(true)
    try {
      await jobsApi.requestPublicJobTitle({ proposedTitle: title, whatsappPhone: phone })
      setSubmittedTitle(title)
      setProposedTitle('')
      setWhatsappPhone('')
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (isRtl ? 'تعذر إرسال الطلب، يرجى التحقق من البيانات والمحاولة مرة أخرى.' : 'Failed to submit request.')
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      style={{
        background: '#ffffff',
        color: '#000000',
        padding: 'clamp(2.5rem, 5.5vw, 3.75rem) 0',
        borderBottom: '1px solid #e4e4e7'
      }}
    >
      <div className="container" style={{ maxWidth: '880px' }}>
        <div
          style={{
            background: '#fafafa',
            border: '2px solid #000000',
            borderRadius: '20px',
            padding: 'clamp(1.4rem, 3.8vw, 2.25rem)'
          }}
        >
          <div style={{ marginBottom: '1.25rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.72rem',
                fontWeight: 900,
                background: '#000000',
                color: '#ffffff',
                padding: '0.24rem 0.7rem',
                borderRadius: '999px',
                marginBottom: '0.6rem'
              }}
            >
              <Briefcase size={13} />
              <span>{isRtl ? 'بدون تسجيل دخول' : 'No Login Required'}</span>
            </div>

            <h2
              style={{
                fontSize: 'clamp(1.2rem, 3vw, 1.55rem)',
                fontWeight: 900,
                margin: 0,
                color: '#000000'
              }}
            >
              {isRtl
                ? 'لم تجد المسمى الوظيفي المطلوب؟ اطلب إضافته لقاعدة البيانات'
                : "Don't See a Job Title? Request to Add It"}
            </h2>
            <p style={{ fontSize: '0.88rem', color: '#52525b', margin: '0.35rem 0 0', lineHeight: 1.6 }}>
              {isRtl
                ? 'أدخل رقم الواتساب والمسمى الوظيفي المقترح وسنضيفه لقاعدة البيانات لتجميع المرشحين تحته.'
                : 'Enter your WhatsApp number and the suggested job title so we can add it to our database and start listing candidates under it.'}
            </p>
          </div>

          {submittedTitle ? (
            <div
              style={{
                background: '#000000',
                color: '#ffffff',
                borderRadius: '14px',
                padding: '1.35rem 1.5rem',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <CheckCircle2 size={24} />
                <div>
                  <div style={{ fontWeight: 900, fontSize: '0.96rem' }}>
                    {isRtl
                      ? `تم استلام طلب إضافة المسمى: "${submittedTitle}"`
                      : `Request received for: "${submittedTitle}"`}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#d4d4d8', marginTop: '0.2rem' }}>
                    {isRtl
                      ? 'شكراً لك! سيظهر الطلب لدى فريقنا لمراجعته وإضافته.'
                      : 'Thank you! Our team will review your request soon.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSubmittedTitle('')}
                style={{
                  padding: '0.55rem 1rem',
                  borderRadius: '8px',
                  border: '1.5px solid #ffffff',
                  background: '#ffffff',
                  color: '#000000',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                {isRtl ? 'إرسال طلب آخر' : 'Submit Another'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && (
                <div
                  style={{
                    marginBottom: '0.9rem',
                    padding: '0.7rem 0.9rem',
                    borderRadius: '10px',
                    background: '#000000',
                    color: '#ffffff',
                    fontSize: '0.84rem',
                    fontWeight: 700
                  }}
                >
                  {error}
                </div>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
                  gap: '0.85rem',
                  alignItems: 'end'
                }}
              >
                <div>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.82rem',
                      fontWeight: 800,
                      marginBottom: '0.35rem',
                      color: '#000000'
                    }}
                  >
                    <Briefcase size={14} />
                    <span>{isRtl ? 'المسمى الوظيفي المقترح *' : 'Suggested Job Title *'}</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    placeholder={isRtl ? 'مثال: فني صيانة تبريد وتكييف' : 'e.g. HVAC Maintenance Tech'}
                    value={proposedTitle}
                    onChange={(e) => setProposedTitle(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.72rem 0.9rem',
                      borderRadius: '10px',
                      border: '2px solid #000000',
                      background: '#ffffff',
                      color: '#000000',
                      fontSize: '0.92rem',
                      fontWeight: 600,
                      outline: 'none'
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.82rem',
                      fontWeight: 800,
                      marginBottom: '0.35rem',
                      color: '#000000'
                    }}
                  >
                    <MessageCircle size={14} />
                    <span>{isRtl ? 'رقم الواتساب *' : 'WhatsApp Number *'}</span>
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    placeholder="010XXXXXXXX"
                    value={whatsappPhone}
                    onChange={(e) => setWhatsappPhone(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.72rem 0.9rem',
                      borderRadius: '10px',
                      border: '2px solid #000000',
                      background: '#ffffff',
                      color: '#000000',
                      fontSize: '0.92rem',
                      fontWeight: 600,
                      outline: 'none',
                      textAlign: isRtl ? 'right' : 'left'
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    minHeight: '48px',
                    padding: '0.72rem 1.35rem',
                    borderRadius: '10px',
                    border: '2px solid #000000',
                    background: '#000000',
                    color: '#ffffff',
                    fontSize: '0.9rem',
                    fontWeight: 900,
                    cursor: submitting ? 'wait' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.45rem',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Send size={15} />
                  <span>{submitting ? (isRtl ? 'جاري الإرسال...' : 'Sending...') : (isRtl ? 'إرسال الطلب' : 'Send Request')}</span>
                </button>
              </div>

              <div
                style={{
                  marginTop: '1rem',
                  paddingTop: '0.85rem',
                  borderTop: '1px solid #e4e4e7',
                  fontSize: '0.79rem',
                  color: '#52525b',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  flexWrap: 'wrap'
                }}
              >
                <Star size={13} fill="#000000" color="#000000" />
                <span>
                  {isRtl
                    ? 'ملحوظة: الشركات المشتركة داخل النظام لها أولوية قصوى في مراجعة وإضافة المسميات الوظيفية المقترحة.'
                    : 'Note: Active subscribers inside the system have priority review when suggesting new job titles.'}
                </span>
                <Link
                  to="/login"
                  style={{ color: '#000000', fontWeight: 800, textDecoration: 'underline' }}
                >
                  {isRtl ? 'دخول المشتركين' : 'Subscriber Login'}
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
