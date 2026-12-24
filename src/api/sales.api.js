import api from './client';

export const salesApi = {
  // Shared
  getConfig: () => api.get('/sales/config'),
  getAnalytics: (params) => api.get('/sales/analytics', { params }),

  // Companies (check phone, create paid, renew paid, assign)
  checkCompanyPhone: (phone) => api.get('/sales/companies/check-phone', { params: { phone } }),
  createPaidCompany: (payload) => api.post('/sales/companies', payload),
  renewPaidCompany: (companyId, payload) => api.post(`/sales/companies/${companyId}/renew`, payload),
  assignCompany: (companyId, targetMemberId) => api.post(`/sales/companies/${companyId}/assign`, { targetMemberId }),

  // Free 1-month exception requests
  listFreeRequests: (params) => api.get('/sales/free-requests', { params }),
  createFreeRequest: (payload) => api.post('/sales/free-requests', payload),
  reviewFreeRequest: (id, payload) => api.post(`/sales/free-requests/${id}/review`, payload),

  // Admin-sent sales leads
  listLeads: (params) => api.get('/sales/leads', { params }),
  createLead: (payload) => api.post('/sales/leads', payload),
  cancelLead: (leadId) => api.patch(`/sales/leads/${leadId}/cancel`),

  // Super Admin only
  updateConfig: (payload) => api.put('/sales/config', payload),
  listTeams: () => api.get('/sales/teams'),
  createTeam: (payload) => api.post('/sales/teams', payload),
  updateTeam: (teamId, payload) => api.patch(`/sales/teams/${teamId}`, payload),
  deleteTeam: (teamId) => api.delete(`/sales/teams/${teamId}`),
  createMember: (teamId, payload) => api.post(`/sales/teams/${teamId}/members`, payload),
  updateMember: (memberId, payload) => api.patch(`/sales/members/${memberId}`, payload),
  removeMember: (teamId, memberId) => api.delete(`/sales/teams/${teamId}/members/${memberId}`)
};
