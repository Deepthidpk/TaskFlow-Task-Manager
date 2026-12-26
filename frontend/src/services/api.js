import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || '';

    const isAuthEndpoint =
      url.includes('/auth/login/') ||
      url.includes('/auth/register/') ||
      url.includes('/auth/refresh/') ||
      url.includes('/auth/logout/');

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = api.post('/auth/refresh/').finally(() => {
            refreshPromise = null;
          });
        }
        await refreshPromise;
        return api(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (!data) {
    if (error?.message === 'Network Error') {
      return 'Unable to connect to the server. Please check that the backend is running.';
    }
    return fallback;
  }

  if (typeof data === 'string') return data;
  if (data.detail) return data.detail;
  if (data.non_field_errors?.length) return data.non_field_errors[0];

  const fieldErrors = Object.entries(data)
    .map(([, val]) => (Array.isArray(val) ? val[0] : val))
    .filter(Boolean);

  return fieldErrors.length > 0 ? fieldErrors[0] : fallback;
}

export function extractFieldErrors(error) {
  const data = error?.response?.data;
  if (!data || typeof data !== 'object') return {};

  const result = {};
  for (const [key, val] of Object.entries(data)) {
    if (key === 'detail' || key === 'non_field_errors') continue;
    result[key] = Array.isArray(val) ? val[0] : String(val);
  }
  return result;
}

export default api;
