/**
 * Client-side plain-text sanitization helper.
 * Ensures user-entered text in form boxes cannot carry HTML/script/event-handler payloads
 * before hitting state or API requests. (Server-side sanitize.middleware.js remains authoritative.)
 */
export function sanitizePlainText(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  let clean = value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

  let prev;
  let guard = 0;
  do {
    prev = clean;
    clean = clean
      .replace(/<(script|style|iframe|object|embed|svg|math|form|link|meta)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<[^>]+>/g, '');
    guard += 1;
  } while (clean !== prev && guard < 5);

  clean = clean
    .replace(/j\s*a\s*v\s*a\s*s\s*c\s*r\s*i\s*p\s*t\s*:/gi, '')
    .replace(/v\s*b\s*s\s*c\s*r\s*i\s*p\s*t\s*:/gi, '')
    .replace(/d\s*a\s*t\s*a\s*:\s*text\/html/gi, '')
    .replace(/\bon[a-z]+\s*=/gi, '')
    .trim();

  return clean.slice(0, maxLen);
}

/**
 * Normalizes a phone string to digits/+ only for safe tel/WhatsApp inputs.
 */
export function sanitizePhoneInput(value, maxLen = 20) {
  if (typeof value !== 'string') return '';
  return value.replace(/[^\d+]/g, '').slice(0, maxLen);
}
