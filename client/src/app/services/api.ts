import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  const tenantId = localStorage.getItem('tenantId');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (tenantId) {
    config.headers['X-Tenant-Id'] = tenantId;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('tenantId');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

export function setAuth(token: string, tenantId: string) {
  localStorage.setItem('token', token);
  localStorage.setItem('tenantId', tenantId);
}

export function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('tenantId');
}

export function getAuth() {
  return {
    token: localStorage.getItem('token'),
    tenantId: localStorage.getItem('tenantId')
  };
}
