import api from './api';

export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  verifyOTP: (data) => api.post('/auth/verify-otp', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  getMe: () => api.get('/auth/me'),
};

export const userService = {
  updateProfile: (data) => api.put('/users/profile', data),
  uploadDocument: (formData) =>
    api.post('/users/upload-document', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateLocation: (data) => api.put('/users/location', data),
  toggleAvailability: () => api.put('/users/toggle-availability'),
  getDonorProfile: (id) => api.get(`/users/donor/${id}`),
};

export const requestService = {
  createRequest: (data) => api.post('/requests', data),
  acceptRequest: (id) => api.post(`/requests/${id}/accept`),
  updateStatus: (id, data) => api.put(`/requests/${id}/status`, data),
  getMyRequests: (params) => api.get('/requests/my-requests', { params }),
  getDonorRequests: (params) => api.get('/requests/donor-requests', { params }),
  getAllRequests: (params) => api.get('/requests/all', { params }),
  getRequestById: (id) => api.get(`/requests/${id}`),
};

export const donationService = {
  getHistory: (params) => api.get('/donations/history', { params }),
  getDonationById: (id) => api.get(`/donations/${id}`),
  submitFeedback: (data) => api.post('/donations/feedback', data),
};

export const notificationService = {
  getNotifications: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
};

export const verificationService = {
  getPending: (params) => api.get('/verification/pending', { params }),
  updateVerification: (data) => api.put('/verification/update', data),
  verifyDocument: (data) => api.put('/verification/document', data),
};

export const reportService = {
  getDashboardStats: () => api.get('/reports/dashboard'),
  generateReport: (data) =>
    api.post('/reports/generate', data, { responseType: 'blob' }),
};

export const adminService = {
  getSystemOverview: () => api.get('/admin/overview'),
  // Users CRUD
  getAllUsers: (params) => api.get('/admin/users', { params }),
  getUserById: (id) => api.get(`/admin/users/${id}`),
  createUser: (data) => api.post('/admin/users', data),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  updateUserStatus: (id, data) => api.put(`/admin/users/${id}/status`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  // Hospitals
  getHospitals: (params) => api.get('/admin/hospitals', { params }),
  updateHospitalVerification: (id, data) => api.put(`/admin/hospitals/${id}/verify`, data),
  // Requests
  getAllRequests: (params) => api.get('/admin/requests', { params }),
  // Activity logs
  getActivityLogs: (params) => api.get('/admin/activity-logs', { params }),
};

