import axios from 'axios';

const rawApiBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8085').trim().replace(/\/+$/, '');
const API_BASE =
  rawApiBase && !/^https?:\/\//i.test(rawApiBase)
    ? `https://${rawApiBase}`
    : rawApiBase;

export const TOKEN_KEY = 'parihara_token';
export const USER_KEY = 'parihara_user';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredAuth(authResponse, rememberMe = true) {
  clearStoredAuth();
  const target = rememberMe ? localStorage : sessionStorage;
  target.setItem(TOKEN_KEY, authResponse.token);
  target.setItem(USER_KEY, JSON.stringify(authResponse.user));
}

export function updateStoredUser(profile) {
  const target = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
  target.setItem(USER_KEY, JSON.stringify(profile));
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => {
    if (
      res.config?.responseType !== 'blob' &&
      typeof res.data === 'string' &&
      res.data.trim().startsWith('<')
    ) {
      return Promise.reject(
        new Error(
          `Backend API returned HTML instead of JSON (${API_BASE}). Verify VITE_API_BASE_URL points to the parihara-api URL.`
        )
      );
    }
    return res;
  },
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes('/api/auth/login')) {
      clearStoredAuth();
      window.dispatchEvent(new CustomEvent('parihara:unauthorized'));
    }
    return Promise.reject(err);
  }
);

export function getApiError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err?.response) {
    if (err?.message && err.message.startsWith('Backend API returned HTML')) {
      return err.message;
    }
    return `Cannot connect to the Parihara backend server (${API_BASE}). Make sure the Spring Boot server is running.`;
  }
  return err.response.data?.message || fallback;
}

export function getFieldErrors(err) {
  return err?.response?.data?.fieldErrors || {};
}

export function getDocumentUrl(docId) {
  return `${API_BASE}/api/documents/${docId}`;
}

export function getSharedUpiQrUrl(ref) {
  return `${API_BASE}/api/campaigns/share/${encodeURIComponent(ref)}/upi-qr`;
}

export async function fetchDocumentBlobUrl(docId) {
  const res = await api.get(`/api/documents/${docId}`, { responseType: 'blob' });
  return {
    url: URL.createObjectURL(res.data),
    contentType: res.headers['content-type'] || res.data.type,
  };
}

export default api;
