import axios from 'axios';

const defaultApiUrl = import.meta.env.PROD ? 'https://salmabeautyparlor.com/api' : '';
const configuredApiUrl = (import.meta.env.VITE_API_URL || defaultApiUrl).replace(/\/+$/, '');
const apiBaseUrl = configuredApiUrl.endsWith('/api') ? configuredApiUrl : `${configuredApiUrl}/api`;

const api = axios.create({ baseURL: apiBaseUrl, timeout: 15000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isLogin = err.config?.url?.includes('/auth/login');
    if (err.response?.status === 401 && !isLogin) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(err);
  }
);

export const errMsg = (err) => {
  const data = err.response?.data;
  if (data?.details?.length) return data.details.map((d) => `${d.field}: ${d.message}`).join(', ');
  if (data?.message) return data.message;
  if (err.code === 'ERR_NETWORK') return 'Cannot reach the server';
  return err.message || 'Something went wrong';
};

export default api;
