import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axiosInstance';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check current session on application mount
  // Calls GET /customers/me to verify JWT HttpOnly cookie
  const checkAuthStatus = async () => {
    try {
      const response = await api.get('/customers/me');
      if (response.data.success && response.data.customer) {
        setCustomer(response.data.customer);
      } else {
        setCustomer(null);
      }
    } catch (err) {
      // 401 or network error indicates unauthenticated session
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuthStatus();
  }, []);

  // Register function
  const register = async ({ fullName, email, password, phone }) => {
    const response = await api.post('/customers/register', {
      fullName,
      email,
      password,
      phone,
    });
    return response.data;
  };

  // Login function
  const login = async ({ email, password }) => {
    const response = await api.post('/customers/login', {
      email,
      password,
    });
    if (response.data.success && response.data.customer) {
      setCustomer(response.data.customer);
    }
    return response.data;
  };

  // Logout function
  const logout = async () => {
    try {
      await api.post('/customers/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setCustomer(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        customer,
        loading,
        register,
        login,
        logout,
        checkAuthStatus,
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
