import axios from 'axios';

/**
 * Centralized Axios instance for TracePilot API requests.
 *
 * - Reads VITE_API_BASE_URL from frontend/.env (falls back to localhost:5000/api)
 * - Enables withCredentials so the browser automatically sends/receives the
 *   HTTP-only JWT cookie set by the Express backend.
 * - JWT is NEVER stored in localStorage.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper to extract a clean error message from Axios responses
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. The server or database is not responding right now.';
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Cannot reach the TracePilot server. Make sure the backend is running on port 5000.';
  }
  return fallback;
}

// ---------- Authentication APIs (Phase 2) ----------

export async function registerUser({ name, email, password }) {
  const response = await apiClient.post('/auth/register', { name, email, password });
  return response.data;
}

export async function loginUser({ email, password, remember = true }) {
  const response = await apiClient.post('/auth/login', { email, password, remember });
  return response.data;
}

export async function logoutUser() {
  const response = await apiClient.post('/auth/logout');
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me');
  return response.data;
}

export async function updateUserProfile({ name }) {
  const response = await apiClient.put('/auth/profile', { name });
  return response.data;
}

export async function changeUserPassword({ currentPassword, newPassword }) {
  const response = await apiClient.put('/auth/change-password', {
    currentPassword,
    newPassword,
  });
  return response.data;
}

// ---------- Project Management APIs (Phase 3) ----------

export async function fetchProjects() {
  const response = await apiClient.get('/projects');
  return response.data;
}

export async function fetchProjectById(projectId) {
  const response = await apiClient.get(`/projects/${projectId}`);
  return response.data;
}

export async function createProjectApi({ name, description, environment }) {
  const response = await apiClient.post('/projects', { name, description, environment });
  return response.data;
}

export async function updateProjectApi(projectId, updates) {
  const response = await apiClient.put(`/projects/${projectId}`, updates);
  return response.data;
}

export async function deleteProjectApi(projectId) {
  const response = await apiClient.delete(`/projects/${projectId}`);
  return response.data;
}

// ---------- Secure API Key Management APIs (Phase 3) ----------

export async function fetchProjectApiKeys(projectId) {
  const response = await apiClient.get(`/projects/${projectId}/keys`);
  return response.data;
}

export async function createApiKeyApi(projectId, { name }) {
  const response = await apiClient.post(`/projects/${projectId}/keys`, { name });
  return response.data;
}

export async function revokeApiKeyApi(projectId, keyId) {
  const response = await apiClient.patch(`/projects/${projectId}/keys/${keyId}/revoke`);
  return response.data;
}

export async function regenerateApiKeyApi(projectId, keyId) {
  const response = await apiClient.post(`/projects/${projectId}/keys/${keyId}/regenerate`);
  return response.data;
}

// ---------- Phase 5: Real-Time Monitoring & Analytics ----------

export async function fetchOverview(projectId, range = '24h') {
  const response = await apiClient.get(`/projects/${projectId}/overview`, { params: { range } });
  return response.data;
}

export async function fetchProjectRequests(projectId, params = {}) {
  const response = await apiClient.get(`/projects/${projectId}/requests`, { params });
  return response.data;
}

export async function fetchRequestDetail(projectId, requestId) {
  const response = await apiClient.get(`/projects/${projectId}/requests/${requestId}`);
  return response.data;
}

export async function fetchProjectEndpoints(projectId, range = '24h') {
  const response = await apiClient.get(`/projects/${projectId}/endpoints`, { params: { range } });
  return response.data;
}

export async function fetchProjectPerformance(projectId, range = '24h') {
  const response = await apiClient.get(`/projects/${projectId}/performance`, { params: { range } });
  return response.data;
}

// ---------- Phase 6: Error Tracking ----------

export async function fetchProjectErrors(projectId, params = {}) {
  const response = await apiClient.get(`/projects/${projectId}/errors`, { params });
  return response.data;
}

export async function updateErrorStatusApi(projectId, errorId, status) {
  const response = await apiClient.patch(`/projects/${projectId}/errors/${errorId}/status`, { status });
  return response.data;
}

// ---------- Phase 7: Server Health & Database Monitoring ----------

export async function fetchProjectHealth(projectId, range = '1h') {
  const response = await apiClient.get(`/projects/${projectId}/health`, { params: { range } });
  return response.data;
}

export async function fetchProjectDatabase(projectId, range = '24h') {
  const response = await apiClient.get(`/projects/${projectId}/database`, { params: { range } });
  return response.data;
}

// ---------- Phase 8: Alerts & Deployment Tracking ----------

export async function fetchProjectAlerts(projectId) {
  const response = await apiClient.get(`/projects/${projectId}/alerts`);
  return response.data;
}

export async function createAlertApi(projectId, payload) {
  const response = await apiClient.post(`/projects/${projectId}/alerts`, payload);
  return response.data;
}

export async function updateAlertApi(projectId, ruleId, payload) {
  const response = await apiClient.put(`/projects/${projectId}/alerts/${ruleId}`, payload);
  return response.data;
}

export async function toggleAlertApi(projectId, ruleId) {
  const response = await apiClient.patch(`/projects/${projectId}/alerts/${ruleId}/toggle`);
  return response.data;
}

export async function deleteAlertApi(projectId, ruleId) {
  const response = await apiClient.delete(`/projects/${projectId}/alerts/${ruleId}`);
  return response.data;
}

export async function fetchAlertHistory(projectId) {
  const response = await apiClient.get(`/projects/${projectId}/alerts/history`);
  return response.data;
}

export async function markAlertsReadApi(projectId) {
  const response = await apiClient.patch(`/projects/${projectId}/alerts/history/read`);
  return response.data;
}

export async function fetchProjectDeployments(projectId) {
  const response = await apiClient.get(`/projects/${projectId}/deployments`);
  return response.data;
}

export async function createDeploymentApi(projectId, payload) {
  const response = await apiClient.post(`/projects/${projectId}/deployments`, payload);
  return response.data;
}

export async function deleteDeploymentApi(projectId, deploymentId) {
  const response = await apiClient.delete(`/projects/${projectId}/deployments/${deploymentId}`);
  return response.data;
}

export async function compareDeploymentApi(projectId, deploymentId, windowMinutes) {
  const response = await apiClient.get(`/projects/${projectId}/deployments/${deploymentId}/compare`, {
    params: windowMinutes ? { windowMinutes } : {},
  });
  return response.data;
}

export default apiClient;
