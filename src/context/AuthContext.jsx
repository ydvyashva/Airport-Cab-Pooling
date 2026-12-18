import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [driverProfile, setDriverProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await authApi.me();
      setUser(data.user);
      setDriverProfile(data.driverProfile || null);
      return data;
    } catch {
      setUser(null);
      setDriverProfile(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setDriverProfile(null);
    };
    window.addEventListener('skypool:session-expired', onExpired);
    return () => window.removeEventListener('skypool:session-expired', onExpired);
  }, []);

  const login = async (identifier, password) => {
    const data = await authApi.login(identifier, password);
    setUser(data.user);
    setDriverProfile(data.driverProfile || null);
    return data;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    setUser(data.user);
    setDriverProfile(data.driverProfile || null);
    return data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setDriverProfile(null);
    }
  };

  const updateProfile = async (payload) => {
    const data = await authApi.updateProfile(payload);
    setUser(data.user);
    setDriverProfile(data.driverProfile || null);
    return data;
  };

  const hasRole = (...roles) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        driverProfile,
        setDriverProfile,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateProfile,
        refreshSession,
        hasRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
