import axios from 'axios';

// Create a configured Axios instance
// Uses live Railway API by default or overridden via VITE_API_URL
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://v-teams.onrender.com/api',
  timeout: 60000, // 60s timeout to accommodate Render free tier cold start
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Automatically attach Bearer token and current organization to all outgoing requests
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('chatapp_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const userStr = sessionStorage.getItem('chatapp_user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        const orgId = user.currentOrganizationId || user.currentOrganization?._id || user.currentOrganization;
        if (orgId && typeof orgId === 'string') {
          config.headers['x-organization-id'] = orgId;
        }
      } catch (e) {
        // ignore parse error
      }
    }
    // For FormData payloads, remove Content-Type so the browser/axios attaches multipart boundary automatically
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: handle connection refused / 401 unauthorized gracefully
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isHrmsAuthError =
      error.response?.data?.code === 'HRMS_AUTH_REQUIRED' ||
      error.config?.url?.includes('/hrms/');

    if (error.response?.status === 401 && !isHrmsAuthError) {
      sessionStorage.removeItem('chatapp_token');
      sessionStorage.removeItem('chatapp_user');
    }
    if (!error.response) {
      console.warn('API Connection issue:', error.message);
    }
    return Promise.reject(error);
  }
);

// In-flight GET request deduplication & short-lived cache
const inFlightGets = new Map();
const getResponseCache = new Map();
const LONG_CACHE_PREFIXES = ['/todos', '/reminders', '/notes', '/google-calendar/status'];
const LONG_CACHE_TTL_MS = 60000;
const SHORT_CACHE_TTL_MS = 3000;

const getCachePrefix = (url = '') =>
  LONG_CACHE_PREFIXES.find((prefix) => url === prefix || url.startsWith(`${prefix}?`) || url.startsWith(`${prefix}/`));

const invalidateCacheForUrl = (url = '') => {
  const prefix = getCachePrefix(url);
  if (prefix) {
    for (const key of getResponseCache.keys()) {
      if (key.startsWith(prefix)) {
        getResponseCache.delete(key);
      }
    }
    return;
  }
  // For any other mutation, clear short-lived cache entries so subsequent reads stay fresh
  for (const [key, entry] of getResponseCache.entries()) {
    if (!entry.isLong) {
      getResponseCache.delete(key);
    }
  }
};

// Invalidate cached GET responses automatically on mutations
api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (method !== 'get' && config.url) {
    invalidateCacheForUrl(config.url);
  }
  return config;
});

const serializeParams = (params) => {
  if (!params || typeof params !== 'object') return '';
  const keys = Object.keys(params).sort();
  return keys
    .filter((k) => params[k] !== undefined)
    .map((k) => `${k}=${JSON.stringify(params[k])}`)
    .join('&');
};

const rawGet = api.get.bind(api);
api.get = (url, config = {}) => {
  if (config?.skipDedupe || config?.signal) {
    return rawGet(url, config);
  }

  const token = sessionStorage.getItem('chatapp_token') || '';
  let orgId = '';
  try {
    const userStr = sessionStorage.getItem('chatapp_user');
    if (userStr) {
      const user = JSON.parse(userStr);
      orgId = user.currentOrganizationId || user.currentOrganization?._id || user.currentOrganization || '';
    }
  } catch {
    // ignore parse error
  }
  const key = `${url}?${serializeParams(config?.params)}|${token}|${orgId}`;

  const isLong = Boolean(getCachePrefix(url));
  const ttl = isLong ? LONG_CACHE_TTL_MS : SHORT_CACHE_TTL_MS;

  if (!config?.skipCache) {
    const cached = getResponseCache.get(key);
    if (cached && Date.now() - cached.timestamp < ttl) {
      return Promise.resolve(cached.response);
    }
  }

  if (inFlightGets.has(key)) {
    return inFlightGets.get(key);
  }

  const promise = rawGet(url, config)
    .then((response) => {
      if (!config?.skipCache) {
        getResponseCache.set(key, { response, timestamp: Date.now(), isLong });
      }
      return response;
    })
    .finally(() => {
      inFlightGets.delete(key);
    });

  inFlightGets.set(key, promise);
  return promise;
};

export default api;
