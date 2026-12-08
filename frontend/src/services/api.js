import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
const ASSET_BASE_URL = import.meta.env.VITE_ASSET_URL || '';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorizedCallback = handler;
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sims_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const isAuthRoute = error?.config?.url?.includes('/auth/login') || error?.config?.url?.includes('/auth/register');
    if (status === 401 && !isAuthRoute && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    return Promise.reject(error);
  }
);

export function getAssetUrl(relativePath) {
  if (!relativePath) return '';
  if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
    return relativePath;
  }
  return `${ASSET_BASE_URL}${relativePath}`;
}

export function extractErrorMessage(err, fallback = 'An unexpected error occurred.') {
  return err?.response?.data?.message || err?.message || fallback;
}

export function extractFieldErrors(err) {
  return err?.response?.data?.errors || {};
}

export default api;
