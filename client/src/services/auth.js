import api from './api';
import Cookies from 'js-cookie';

export const login = async (email, password) => {
  try {
    const response = await api.post('/users/login', { email, password });

    const token = response.data.token;
    if (token) {

      Cookies.set('token', token, { expires: 1 }); // 1 hari
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }

    return response.data;
  } catch (error) {
    handleError(error, 'Login failed');
  }
};

export const demoLogin = async () => {
  try {
    const response = await api.post('/users/demo-login');
    const token = response.data?.token;
    if (token) {
      Cookies.set('token', token, { expires: 1 });
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    return response.data;
  } catch (error) {
    handleError(error, 'Demo login failed');
  }
};

export const register = async (username, email, password) => {
  try {
    const response = await api.post('/users/register', { username, email, password });
    return response.data;
  } catch (error) {
    handleError(error, 'Registration failed');
  }
};

export const getCurrentUser = async () => {
  try {
    const token = Cookies.get('token');
    if (!token) return null;

    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const response = await api.get('/users/me');
    return response.data;
  } catch (error) {
    console.error('Failed to fetch user:', error.response?.data || error.message);
    return null;
  }
};

export const resendVerificationEmail = async (email) => {
  const response = await api.post('/users/resend-verification', { email });
  return response.data;
};

export const forgotPassword = async (email) => {
  try {
    const response = await api.post('/users/forgot-password', { email });
    return response.data;
  } catch (error) {
    handleError(error, 'Request reset password failed');
  }
};

export const resetPassword = async (token, newPassword) => {
  try {
    const response = await api.post('/users/reset-password', { token, newPassword });
    return response.data;
  } catch (error) {
    handleError(error, 'Reset password failed');
  }
};

const handleError = (error, defaultMessage) => {
  if (error.response) {
    const message =
      error.response.data?.error?.message ||
      error.response.data?.message ||
      error.response.statusText ||
      defaultMessage;
    throw new Error(message);
  } else if (error.request) {
    throw new Error('No response from server. Please try again later.');
  } else {
    throw new Error(`Unexpected error: ${error.message}`);
  }
};
