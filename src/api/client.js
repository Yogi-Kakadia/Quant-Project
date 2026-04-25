import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
const WS_BASE = process.env.REACT_APP_WS_URL || 'ws://localhost:8000';

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// API helpers
export const experimentsAPI = {
  list: () => api.get('/experiments/'),
  get: (id) => api.get(`/experiments/${id}/`),
  create: (data) => api.post('/experiments/', data),
  update: (id, data) => api.patch(`/experiments/${id}/`, data),
  delete: (id) => api.delete(`/experiments/${id}/`),
  addRun: (id, data) => api.post(`/experiments/${id}/add_run/`, data),
  compare: (id) => api.post(`/experiments/${id}/compare/`),
  convergenceData: (id) => api.get(`/experiments/${id}/convergence_data/`),
};

export const runsAPI = {
  get: (id) => api.get(`/experiments/runs/${id}/`),
  cancel: (id) => api.post(`/experiments/runs/${id}/cancel/`),
  paretoAnimation: (id) => api.get(`/experiments/runs/${id}/pareto_animation/`),
  pcaAnalysis: (id) => api.get(`/experiments/runs/${id}/pca_analysis/`),
};

export const problemsAPI = {
  list: () => api.get('/problems/'),
  get: (name) => api.get(`/problems/${name}/`),
  evaluate: (name, x) => api.post(`/problems/${name}/evaluate/`, { x }),
};

export const algorithmsAPI = {
  list: () => api.get('/algorithms/'),
  get: (name) => api.get(`/algorithms/${name}/`),
};

export const createWebSocket = (runId) => {
  return new WebSocket(`${WS_BASE}/ws/simulation/${runId}/`);
};
