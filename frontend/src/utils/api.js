import axios from 'axios';

export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';
export const API_BASE_URL = `${BACKEND_URL}/api`;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = token;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const userType = localStorage.getItem('userType');
        
        if (!refreshToken || !userType) {
          throw new Error('No refresh token or user type');
        }

        const refreshEndpoint = userType === 'admin' ? '/admin/refresh' : 
                                userType === 'staff' ? '/staff/refresh' : 
                                '/citizen/refresh';

        const res = await axios.post(`${API_BASE_URL}${refreshEndpoint}`, { refreshToken });
        
        if (res.status === 200) {
          localStorage.setItem('token', res.data.token);
          localStorage.setItem('refreshToken', res.data.refreshToken);
          apiClient.defaults.headers.common['Authorization'] = res.data.token;
          originalRequest.headers['Authorization'] = res.data.token;
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('userType');
        window.location.href = '/'; // Redirect to login
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export const apiCall = async (endpoint, method = 'GET', body = null) => {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
  return response;
};

export const extractErrorMessage = (error, fallback = 'Something went wrong') => {
  const data = error?.response?.data;

  if (typeof data === 'string') return data;
  if (data?.msg) return data.msg;
  if (data?.message) return data.message;
  if (data?.error?.msg) return data.error.msg;
  if (data?.error?.message) return data.error.message;
  if (typeof data?.error === 'string') return data.error;
  if (data?.error && typeof data.error === 'object') {
    const flattened = Object.values(data.error)
      .flatMap((value) => {
        if (Array.isArray(value)) return value.filter(Boolean);
        if (typeof value === 'string') return [value];
        return [];
      })
      .filter(Boolean);

    if (flattened.length) return flattened[0];
  }

  if (error?.message) return error.message;
  return fallback;
};

export const extractSuccessMessage = (response, fallback = 'Operation completed successfully') => {
  const data = response?.data;
  if (data?.msg) return data.msg;
  if (data?.message) return data.message;
  return fallback;
};
