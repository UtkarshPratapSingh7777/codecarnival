export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';
export const API_BASE_URL = `${BACKEND_URL}/api`;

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
