import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8085';

export const TOKEN_KEY = 'parihara_token';
export const USER_KEY = 'parihara_user';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes('/api/auth/login')) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.dispatchEvent(new CustomEvent('parihara:unauthorized'));
    }
    return Promise.reject(err);
  }
);

export function getApiError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err?.response) {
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

export async function fetchDocumentBlobUrl(docId) {
  const res = await api.get(`/api/documents/${docId}`, { responseType: 'blob' });
  return {
    url: URL.createObjectURL(res.data),
    contentType: res.headers['content-type'] || res.data.type,
  };
}

export default api;
