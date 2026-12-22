import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  setStoredAuth,
  TOKEN_KEY,
  updateStoredUser,
} from '../api/client';
import { authApi, notificationApi } from '../api/services';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(Boolean(getStoredToken()));
  const [unreadCount, setUnreadCount] = useState(0);

  const persistAuth = useCallback((authResponse, rememberMe) => {
    const keepPersistent =
      typeof rememberMe === 'boolean' ? rememberMe : Boolean(localStorage.getItem(TOKEN_KEY));
    setStoredAuth(authResponse, keepPersistent);
    setToken(authResponse.token);
    setUser(authResponse.user);
  }, []);

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
    setUnreadCount(0);
  }, []);

  const refreshUnread = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const res = await notificationApi.list({ page: 0, size: 1 });
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // ignore background poll errors
    }
  }, []);

  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener('parihara:unauthorized', onUnauthorized);
    return () => window.removeEventListener('parihara:unauthorized', onUnauthorized);
  }, [logout]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let mounted = true;
    authApi
      .me()
      .then((profile) => {
        if (!mounted) return;
        setUser(profile);
        updateStoredUser(profile);
        return refreshUnread();
      })
      .catch(() => {
        if (mounted) logout();
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [token, logout, refreshUnread]);

  const login = useCallback(
    async (credentials, rememberMe = true) => {
      const res = await authApi.login(credentials);
      persistAuth(res, rememberMe);
      return res;
    },
    [persistAuth]
  );

  const register = useCallback(
    async (payload) => {
      const res = await authApi.register(payload);
      persistAuth(res, true);
      return res;
    },
    [persistAuth]
  );

  const updateRoles = useCallback(
    async (roles) => {
      const res = await authApi.updateRoles(roles);
      persistAuth(res);
      return res;
    },
    [persistAuth]
  );

  const hasRole = useCallback(
    (role) => Array.isArray(user?.roles) && user.roles.includes(role),
    [user]
  );

  const primaryDashboardPath = useCallback(() => {
    if (hasRole('ADMIN')) return '/admin';
    if (hasRole('RECIPIENT') && !hasRole('DONOR')) return '/recipient';
    return '/donor';
  }, [hasRole]);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        isAuthenticated: Boolean(token && user),
        unreadCount,
        setUnreadCount,
        refreshUnread,
        login,
        register,
        logout,
        updateRoles,
        hasRole,
        primaryDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
