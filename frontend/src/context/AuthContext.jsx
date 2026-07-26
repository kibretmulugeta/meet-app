import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('scheduler_token') || '');
  const [loading, setLoading] = useState(true);

  // Fetch logged in user profile on load or token change
  useEffect(() => {
    const initAuth = async () => {
      if (token) {
        try {
          const res = await api.get('/api/users/me');
          setUser(res.data);
        } catch (err) {
          console.error("Session expired or invalid token:", err);
          logout();
        }
      }
      setLoading(false);
    };

    initAuth();
  }, [token]);

  const saveAuthData = (data) => {
    setToken(data.access_token);
    setUser(data.user);
    localStorage.setItem('scheduler_token', data.access_token);
  };

  const login = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password });
    saveAuthData(res.data);
    return res.data;
  };

  const register = async (email, password, fullName, phoneNumber, timezone) => {
    const res = await api.post('/api/auth/register', {
      email,
      password,
      full_name: fullName,
      phone_number: phoneNumber,
      timezone: timezone || Intl.DateTimeFormat().resolvedOptions().timeZone
    });
    saveAuthData(res.data);
    return res.data;
  };

  const loginWithGoogle = async (code, redirectUri) => {
    const res = await api.post('/api/auth/google', { code, redirect_uri: redirectUri });
    saveAuthData(res.data);
    return res.data;
  };

  const loginWithGitHub = async (code, redirectUri) => {
    const res = await api.post('/api/auth/github', { code, redirect_uri: redirectUri });
    saveAuthData(res.data);
    return res.data;
  };

  const updateUserProfile = async (updateData) => {
    const res = await api.put('/api/users/me', updateData);
    setUser(res.data);
    return res.data;
  };

  const logout = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('scheduler_token');
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      isAuthenticated: !!user,
      login,
      register,
      loginWithGoogle,
      loginWithGitHub,
      updateUserProfile,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
