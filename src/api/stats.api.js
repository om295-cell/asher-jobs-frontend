import api from './client';

export const statsApi = {
  getStats: () => api.get('/stats'),
  getJobAvailability: () => api.get('/stats/job-availability'),
  recordVisit: () => api.post('/stats/visit')
};
