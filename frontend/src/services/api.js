import axios from 'axios';

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();
const isValidHttpUrl = /^https?:\/\/[^<>\s]+$/i.test(rawBaseUrl);
const baseURL = isValidHttpUrl
  ? rawBaseUrl.replace(/\/+$/, '')
  : (import.meta.env.PROD ? 'https://seung-hxw9.onrender.com/api' : '/api');

let inMemoryAccessToken = null;
export function setAccessToken(token) {
  inMemoryAccessToken = token || null;
}

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (inMemoryAccessToken) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthRoute =
      original?.url?.includes('/auth/login') ||
      original?.url?.includes('/auth/refresh') ||
      original?.url?.includes('/auth/logout');

    if (status === 401 && !original?._retry && !isAuthRoute) {
      original._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = api.post('/auth/refresh').finally(() => {
            refreshPromise = null;
          });
        }
        const res = await refreshPromise;
        const nextToken = res.data?.data?.accessToken;
        if (nextToken) setAccessToken(nextToken);
        original.headers.Authorization = nextToken ? `Bearer ${nextToken}` : undefined;
        return api(original);
      } catch {
        setAccessToken(null);
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const details = error?.response?.data?.details;
  if (Array.isArray(details) && details.length > 0) {
    return details.map((d) => `${d.field ? d.field + ': ' : ''}${d.message}`).join(' • ');
  }
  return error?.response?.data?.message || error?.message || fallback;
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/api/media/') || url.startsWith('/uploads/')) {
    const apiOrigin = baseURL.startsWith('http') ? baseURL.replace(/\/api\/?$/, '') : '';
    return `${apiOrigin}${url}`;
  }
  return url;
}

export async function downloadBlob(url, filename) {
  const response = await api.get(url, { responseType: 'blob' });
  const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}
