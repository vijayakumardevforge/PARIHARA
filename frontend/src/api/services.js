import api from './client';

export const authApi = {
  register: (data) => api.post('/api/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/api/auth/login', data).then((r) => r.data),
  me: () => api.get('/api/users/me').then((r) => r.data),
  updateRoles: (roles) => api.patch('/api/users/me/roles', { roles }).then((r) => r.data),
  deactivate: () => api.post('/api/users/me/deactivate').then((r) => r.data),
  deleteAccount: () => api.delete('/api/users/me').then((r) => r.data),
};

export const categoryApi = {
  listActive: () => api.get('/api/categories').then((r) => r.data),
  listAllAdmin: () => api.get('/api/admin/categories').then((r) => r.data),
  create: (data) => api.post('/api/admin/categories', data).then((r) => r.data),
  update: (id, data) => api.put(`/api/admin/categories/${id}`, data).then((r) => r.data),
};

export const campaignApi = {
  searchPublic: (params = {}) => api.get('/api/campaigns', { params }).then((r) => r.data),
  getById: (id) => api.get(`/api/campaigns/${id}`).then((r) => r.data),
  getByShareRef: (ref) => api.get(`/api/campaigns/share/${encodeURIComponent(ref)}`).then((r) => r.data),
  getMy: () => api.get('/api/campaigns/my').then((r) => r.data),
  getOwnerDetails: (id) => api.get(`/api/campaigns/${id}/owner-details`).then((r) => r.data),
  create: (data) => api.post('/api/campaigns', data).then((r) => r.data),
  update: (id, data) => api.put(`/api/campaigns/${id}`, data).then((r) => r.data),
  submit: (id) => api.post(`/api/campaigns/${id}/submit`).then((r) => r.data),
  publish: (id) => api.post(`/api/campaigns/${id}/publish`).then((r) => r.data),
  updateConsent: (id, consentShareDetails) =>
    api.patch(`/api/campaigns/${id}/consent`, { consentShareDetails }).then((r) => r.data),
  updatePublicShare: (id, publicShareEnabled) =>
    api.patch(`/api/campaigns/${id}/public-share`, { publicShareEnabled }).then((r) => r.data),
  cancel: (id) => api.post(`/api/campaigns/${id}/cancel`).then((r) => r.data),
  listDocuments: (id) => api.get(`/api/campaigns/${id}/documents`).then((r) => r.data),
  uploadDocument: (id, docType, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api
      .post(`/api/campaigns/${id}/documents`, fd, {
        params: { docType },
        headers: { 'Content-Type': undefined },
      })
      .then((r) => r.data);
  },
  updateProgress: (id, data) => api.patch(`/api/campaigns/${id}/progress`, data).then((r) => r.data),
  recordAcknowledgement: (id, data) =>
    api.post(`/api/campaigns/${id}/acknowledgements`, data).then((r) => r.data),
  listAcknowledgements: (id) => api.get(`/api/campaigns/${id}/acknowledgements`).then((r) => r.data),
  verifyAcknowledgement: (campaignId, supportId, confirmReceived) =>
    api
      .post(`/api/campaigns/${campaignId}/acknowledgements/${supportId}/verify`, { confirmReceived })
      .then((r) => r.data),
  submitComplaint: (id, data) => api.post(`/api/campaigns/${id}/complaints`, data).then((r) => r.data),
};

export const donorApi = {
  supportedCampaigns: () => api.get('/api/donor/supported-campaigns').then((r) => r.data),
};

export const recipientApi = {
  acknowledgements: () => api.get('/api/recipient/acknowledgements').then((r) => r.data),
};

export const notificationApi = {
  list: (params = { page: 0, size: 30 }) => api.get('/api/notifications', { params }).then((r) => r.data),
  markRead: (id) => api.patch(`/api/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/api/notifications/read-all').then((r) => r.data),
};

export const adminApi = {
  stats: () => api.get('/api/admin/stats').then((r) => r.data),
  listCampaigns: (params = {}) => api.get('/api/admin/campaigns', { params }).then((r) => r.data),
  startReview: (id) => api.post(`/api/admin/campaigns/${id}/start-review`).then((r) => r.data),
  decide: (id, data) => api.patch(`/api/admin/campaigns/${id}/decision`, data).then((r) => r.data),
  listUsers: (params = {}) => api.get('/api/admin/users', { params }).then((r) => r.data),
  updateUserStatus: (id, accountStatus) =>
    api.patch(`/api/admin/users/${id}/status`, { accountStatus }).then((r) => r.data),
  listComplaints: (params = {}) => api.get('/api/admin/complaints', { params }).then((r) => r.data),
  resolveComplaint: (id, data) => api.patch(`/api/admin/complaints/${id}`, data).then((r) => r.data),
  auditLogs: (params = {}) => api.get('/api/admin/audit-logs', { params }).then((r) => r.data),
};
