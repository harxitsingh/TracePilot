import axios from 'axios';

/**
 * Centralized Axios instance for TracePilot API requests.
 *
 * - Reads VITE_API_BASE_URL from client/.env (falls back to localhost:5000/api)
 * - Enables withCredentials so the browser automatically sends/receives the
 *   HTTP-only JWT cookie set by the Express backend.
 * - JWT is NEVER stored in localStorage.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper to extract a clean error message from Axios responses
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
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

export default apiClient;
