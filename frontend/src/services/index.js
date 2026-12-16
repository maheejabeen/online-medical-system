// API service functions grouped by feature.
// Pages and Redux thunks call these instead of using fetch directly.
import { api } from './apiClient.js';

export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (data) => api.post('/auth/register', data),
  applyAsDoctor: (data) => api.post('/auth/register-doctor', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  updateMe: (data) => api.put('/auth/me', data),
  changePassword: (data) => api.post('/auth/change-password', data),
};

export const publicService = {
  stats: () => api.get('/public/stats'),
  contact: (data) => api.post('/contact', data),
  health: () => api.get('/health'),
};

export const doctorService = {
  list: (params) => api.get('/doctors', params),
  get: (id) => api.get(`/doctors/${id}`),
  specialties: () => api.get('/doctors/specialties'),
  availability: (id, date, signal) => api.get(`/doctors/${id}/availability`, { date }, { signal }),
};

export const appointmentService = {
  list: (params) => api.get('/appointments', params),
  get: (id) => api.get(`/appointments/${id}`),
  create: (data) => api.post('/appointments', data),
  reschedule: (id, data) => api.put(`/appointments/${id}`, data),
  setStatus: (id, status, reason) => api.patch(`/appointments/${id}/status`, { status, reason }),
  remove: (id) => api.delete(`/appointments/${id}`),
  addNote: (id, text) => api.post(`/appointments/${id}/notes`, { text }),
  editNote: (id, noteId, text) => api.put(`/appointments/${id}/notes/${noteId}`, { text }),
};

export const patientService = {
  list: (params) => api.get('/patients', params),
  get: (id) => api.get(`/patients/${id}`),
  update: (id, data) => api.put(`/patients/${id}`, data),
};

export const doctorPortalService = {
  profile: () => api.get('/doctor/profile'),
  updateProfile: (data) => api.put('/doctor/profile', data),
  schedule: () => api.get('/doctor/schedule'),
  updateSchedule: (data) => api.put('/doctor/schedule', data),
  addUnavailable: (data) => api.post('/doctor/availability', data),
  updateUnavailable: (id, data) => api.put(`/doctor/availability/${id}`, data),
  removeUnavailable: (id) => api.delete(`/doctor/availability/${id}`),
  stats: () => api.get('/doctor/stats'),
};

export const recordService = {
  list: (params) => api.get('/medical-records', params),
  upload: (data) => api.post('/medical-records', data),
  remove: (id) => api.delete(`/medical-records/${id}`),
  prescriptions: (params) => api.get('/prescriptions', params),
};

export const reviewService = {
  list: (params) => api.get('/reviews', params),
  create: (data) => api.post('/reviews', data),
  update: (id, data) => api.put(`/reviews/${id}`, data),
  remove: (id) => api.delete(`/reviews/${id}`),
};

export const notificationService = {
  list: (params) => api.get('/notifications', params),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  remove: (id) => api.delete(`/notifications/${id}`),
  announcements: () => api.get('/announcements'),
};

export const supportService = {
  list: (params) => api.get('/support/tickets', params),
  create: (data) => api.post('/support/tickets', data),
  update: (id, data) => api.patch(`/support/tickets/${id}`, data),
};

export const adminService = {
  dashboard: () => api.get('/admin/dashboard'),
  users: (params) => api.get('/admin/users', params),
  createUser: (data) => api.post('/admin/users', data),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  doctors: (params) => api.get('/admin/doctors', params),
  updateDoctor: (id, data) => api.put(`/admin/doctors/${id}`, data),
  verifyDoctor: (id, status, reason) => api.patch(`/admin/doctors/${id}/verification`, { status, reason }),
  reports: (params) => api.get('/admin/reports', params),
  specialties: () => api.get('/admin/specialties'),
  createSpecialty: (data) => api.post('/admin/specialties', data),
  updateSpecialty: (id, data) => api.put(`/admin/specialties/${id}`, data),
  deleteSpecialty: (id) => api.delete(`/admin/specialties/${id}`),
  announcements: () => api.get('/admin/announcements'),
  createAnnouncement: (data) => api.post('/admin/announcements', data),
  updateAnnouncement: (id, data) => api.put(`/admin/announcements/${id}`, data),
  deleteAnnouncement: (id) => api.delete(`/admin/announcements/${id}`),
  activity: (params) => api.get('/admin/activity', params),
  settings: () => api.get('/admin/settings'),
  updateSettings: (data) => api.put('/admin/settings', data),
  resetDemo: () => api.post('/admin/reset-demo'),
};
