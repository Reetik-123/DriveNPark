import axios from 'axios';

/**
 * Centralized Axios instance configured for DriveNPark API
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
  withCredentials: true,
});

// Centralized request interceptor with JWT access token injection
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem('accessToken') ||
      localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Centralized response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Standardized error extraction
    const message =
      error.response?.data?.message ||
      error.message ||
      'Unable to connect to the server';
    return Promise.reject({ ...error, customMessage: message });
  }
);

export default api;

