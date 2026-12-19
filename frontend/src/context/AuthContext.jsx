import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { TOKEN_KEY, USER_KEY } from '../api/client';
import { authApi, notificationApi } from '../api/services';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));
  const [unreadCount, setUnreadCount] = useState(0);

  const persistAuth = useCallback((authResponse) => {
    localStorage.setItem(TOKEN_KEY, authResponse.token);
    localStorage.setItem(USER_KEY, JSON.stringify(authResponse.user));
    setToken(authResponse.token);
    setUser(authResponse.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    setUnreadCount(0);
  }, []);

  const refreshUnread = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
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
        localStorage.setItem(USER_KEY, JSON.stringify(profile));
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
    async (credentials) => {
      const res = await authApi.login(credentials);
      persistAuth(res);
      return res;
    },
    [persistAuth]
  );

  const register = useCallback(
    async (payload) => {
      const res = await authApi.register(payload);
      persistAuth(res);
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
