import { apiClient } from './client';

export const authApi = {
  register: (payload) => apiClient.post('/api/v1/auth/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/api/v1/auth/login', payload).then((r) => r.data),
  me: () => apiClient.get('/api/v1/auth/me').then((r) => r.data),
  updateProfile: (payload) => apiClient.patch('/api/v1/auth/me', payload).then((r) => r.data),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient
      .post('/api/v1/auth/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
};
