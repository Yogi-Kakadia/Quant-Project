import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8002/api';
const WS_BASE = process.env.REACT_APP_WS_URL || 'ws://localhost:8002';

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000, // 30s timeout for heavy math
});

api.interceptors.response.use(
  response => response,
  error => {
    console.error('API Error:', error.message);
    return Promise.reject(error);
  }
);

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
  getGenerations: (id) => api.get(`/experiments/generations/?run=${id}`),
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

export const marketAPI = {
  listAssets: () => api.get('/market/assets/'),
  getAsset: (id) => api.get(`/market/assets/${id}/`),
  syncAsset: (id) => api.post(`/market/assets/${id}/sync/`),
  listUniverses: () => api.get('/market/universes/'),
  getUniverse: (id) => api.get(`/market/universes/${id}/`),
  processAnalytics: (id) => api.post(`/market/universes/${id}/process_analytics/`),
  getLatestCovariance: (id) => api.get(`/market/universes/${id}/latest_covariance/`),
};

export const portfolioAPI = {
  listProblems: () => api.get('/portfolio/problems/'),
  getProblem: (id) => api.get(`/portfolio/problems/${id}/`),
  createProblem: (data) => api.post('/portfolio/problems/', data),
  optimize: (id, data) => api.post(`/portfolio/problems/${id}/optimize/`, data),
  listRuns: () => api.get('/portfolio/runs/'),
  getRun: (id) => api.get(`/portfolio/runs/${id}/`),
};

export const createWebSocket = (runId) => {
  return new WebSocket(`${WS_BASE}/ws/simulation/${runId}/`);
};
