import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { adminFetch, apiFetch, refreshAdminToken, setAdminToken } from '../config/api';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const refreshed = await refreshAdminToken();
      if (refreshed?.admin && refreshed?.accessToken) {
        setAdmin(refreshed.admin);
      } else {
        setAdmin(null);
      }
    } catch (_err) {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = useCallback(async (email, password) => {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setAdminToken(data.accessToken);
    setAdmin(data.admin);
    return data.admin;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch (_err) {
      // ignore network errors on logout
    }
    setAdminToken(null);
    setAdmin(null);
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await adminFetch('/api/auth/me', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    setAdmin(data.admin);
    return data.admin;
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        loading,
        isAuthenticated: Boolean(admin),
        login,
        logout,
        updateProfile,
        refreshSession: checkSession
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return ctx;
}
