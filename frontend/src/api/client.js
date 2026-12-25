import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';

const RAW_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, '');

let activeRequests = 0;
let coldStartTimer = null;

function setColdStartSafe(nextValue) {
  const store = useUiStore.getState();
  if (store.coldStartWaiting !== nextValue) {
    store.setColdStartWaiting(nextValue);
  }
}

function trackRequestStart() {
  activeRequests += 1;
  if (activeRequests === 1 && !coldStartTimer) {
    coldStartTimer = window.setTimeout(() => {
      if (activeRequests > 0) {
        setColdStartSafe(true);
      }
    }, 3000);
  }
}

function trackRequestEnd() {
  activeRequests = Math.max(0, activeRequests - 1);
  if (activeRequests === 0) {
    if (coldStartTimer) {
      window.clearTimeout(coldStartTimer);
      coldStartTimer = null;
    }
    setColdStartSafe(false);
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000,
});

apiClient.interceptors.request.use(
  (config) => {
    trackRequestStart();
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    trackRequestEnd();
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => {
    trackRequestEnd();
    return response;
  },
  (error) => {
    trackRequestEnd();
    const status = error?.response?.status;
    const isAuthRoute =
      window.location.pathname === '/login' || window.location.pathname === '/register';

    if (status === 401 && !isAuthRoute) {
      useAuthStore.getState().logout();
      window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(error, fallback = 'Une erreur est survenue.') {
  const detail = error?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }
  if (error?.message === 'Network Error') {
    return 'Impossible de joindre le serveur API. Verifiez que le backend est demarre.';
  }
  return fallback;
}
