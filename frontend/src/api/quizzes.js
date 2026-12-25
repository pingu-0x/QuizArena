import { apiClient } from './client';

export const quizzesApi = {
  listCategories: () => apiClient.get('/api/v1/categories').then((r) => r.data),

  list: (params = {}) => apiClient.get('/api/v1/quizzes', { params }).then((r) => r.data),
  get: (quizId) => apiClient.get(`/api/v1/quizzes/${quizId}`).then((r) => r.data),
  create: (payload) => apiClient.post('/api/v1/quizzes', payload).then((r) => r.data),
  update: (quizId, payload) =>
    apiClient.put(`/api/v1/quizzes/${quizId}`, payload).then((r) => r.data),
  remove: (quizId) => apiClient.delete(`/api/v1/quizzes/${quizId}`),

  listQuestions: (quizId) =>
    apiClient.get(`/api/v1/quizzes/${quizId}/questions`).then((r) => r.data),
  listQuestionBank: (params = {}) =>
    apiClient.get('/api/v1/questions', { params }).then((r) => r.data),
  createQuestion: (quizId, payload) =>
    apiClient.post(`/api/v1/quizzes/${quizId}/questions`, payload).then((r) => r.data),
  deleteQuestion: (questionId) => apiClient.delete(`/api/v1/questions/${questionId}`),
  bulkDeleteQuestions: (questionIds) =>
    apiClient
      .post('/api/v1/questions/bulk-delete', { question_ids: questionIds })
      .then((r) => r.data),

  importFile: (quizId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient
      .post(`/api/v1/quizzes/${quizId}/questions/import`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },

  importOpenTdb: (quizId, params) =>
    apiClient
      .post(`/api/v1/quizzes/${quizId}/questions/import-opentdb`, null, { params })
      .then((r) => r.data),

  getLeaderboard: (quizId) =>
    apiClient.get(`/api/v1/quizzes/${quizId}/leaderboard`).then((r) => r.data),
  getGlobalLeaderboard: (params = {}) =>
    apiClient.get('/api/v1/leaderboard', { params }).then((r) => r.data),
  getStats: (quizId) => apiClient.get(`/api/v1/quizzes/${quizId}/stats`).then((r) => r.data),
};
