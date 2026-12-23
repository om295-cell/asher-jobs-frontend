import api from './client';

export const jobPostLinkApi = {
  // Admin
  extract: (text) => api.post('/job-post-links/admin/extract', { text }),
  create: (payload) => api.post('/job-post-links/admin', payload),
  list: (params) => api.get('/job-post-links/admin', { params }),
  update: (id, payload) => api.patch(`/job-post-links/admin/${id}`, payload),
  checkWhatsapp: (id) => api.post(`/job-post-links/admin/${id}/check-whatsapp`),
  remove: (id) => api.delete(`/job-post-links/admin/${id}`),

  // Admin: Valid phone numbers whitelist
  listValidNumbers: (params) => api.get('/job-post-links/admin/valid-numbers', { params }),
  addValidNumber: (payload) => api.post('/job-post-links/admin/valid-numbers', payload),
  deleteValidNumber: (id) => api.delete(`/job-post-links/admin/valid-numbers/${id}`),

  // Public (/apply/:slug)
  getPublicPost: (slug) => api.get(`/job-post-links/public/${encodeURIComponent(slug)}`),
  checkPhone: (slug, phone) => api.post(`/job-post-links/public/${encodeURIComponent(slug)}/check-phone`, { phone }),
  apply: (slug, payload) => api.post(`/job-post-links/public/${encodeURIComponent(slug)}/apply`, payload)
};
