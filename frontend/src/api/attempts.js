import { apiClient } from './client';

export const attemptsApi = {
  start: (quizId) => apiClient.post(`/api/v1/quizzes/${quizId}/start`).then((r) => r.data),
  submit: (attemptId, answers) =>
    apiClient.post(`/api/v1/attempts/${attemptId}/submit`, { answers }).then((r) => r.data),
  get: (attemptId) => apiClient.get(`/api/v1/attempts/${attemptId}`).then((r) => r.data),
  listMine: () => apiClient.get('/api/v1/attempts/me').then((r) => r.data),
};
