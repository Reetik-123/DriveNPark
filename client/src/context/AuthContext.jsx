import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  // Fetch authenticated user profile
  const fetchCurrentUser = useCallback(async () => {
    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
    if (!token) {
      setCurrentUser(null);
      setLoading(false);
      return null;
    }

    try {
      const res = await api.get('/auth/me');
      setCurrentUser(res.data.user);
      setAuthError('');
      return res.data.user;
    } catch (err) {
      // If access token is expired, attempt token refresh via cookie/refresh token
      if (err.response?.status === 401) {
        try {
          const refreshRes = await api.post('/auth/refresh');
          if (refreshRes.data?.accessToken) {
            localStorage.setItem('accessToken', refreshRes.data.accessToken);
            const userRes = await api.get('/auth/me');
            setCurrentUser(userRes.data.user);
            setAuthError('');
            return userRes.data.user;
          }
        } catch (refreshErr) {
          console.warn('Session refresh failed:', refreshErr.message);
        }
      }

      // If refresh failed or user deactivated, clear local token
      localStorage.removeItem('accessToken');
      localStorage.removeItem('token');
      setCurrentUser(null);
      disconnectSocket();
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  // Login handler
  const login = async (email, password) => {
    setAuthError('');
    try {
      const res = await api.post('/auth/login', { email, password });
      const { accessToken, user } = res.data;
      if (accessToken) {
        localStorage.setItem('accessToken', accessToken);
      }
      setCurrentUser(user);
      return user;
    } catch (err) {
      const msg = err.response?.data?.message || err.customMessage || 'Login failed. Please check your credentials.';
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  // Register handler (FINDER or PROVIDER)
  const register = async ({ name, email, password, role }) => {
    setAuthError('');
    try {
      const res = await api.post('/auth/register', { name, email, password, role });
      const { accessToken, user } = res.data;
      if (accessToken) {
        localStorage.setItem('accessToken', accessToken);
      }
      setCurrentUser(user);
      return user;
    } catch (err) {
      const msg = err.response?.data?.message || err.customMessage || 'Registration failed.';
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.warn('Logout API warning:', err.message);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('token');
      setCurrentUser(null);
      disconnectSocket();
    }
  };

  // Helper getters
  const isAuthenticated = Boolean(currentUser);
  const isSuspended = currentUser?.isActive === false;
  const role = currentUser?.role || null;
  const isFinder = role === 'FINDER';
  const isProvider = role === 'PROVIDER';
  const isAdmin = role === 'ADMIN';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        authError,
        isAuthenticated,
        isSuspended,
        role,
        isFinder,
        isProvider,
        isAdmin,
        login,
        register,
        logout,
        fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;

