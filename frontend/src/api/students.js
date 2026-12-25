import { apiClient } from './client';

export const studentsApi = {
  getMyStats: () => apiClient.get('/api/v1/students/me/stats').then((r) => r.data),
};
