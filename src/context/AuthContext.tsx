'use client';

import { apiRequest, clearToken, getStoredToken, storeToken } from '@/lib/api';
import type { User } from '@/types/api';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type LoginPayload = {
  email: string;
  password: string;
  device_name?: string;
};

type LoginResponse = {
  token: string;
  user: User;
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  primaryRole: string;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const currentUser = await apiRequest<User>('/me');
      setUser(currentUser);
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();

    const handleUnauthorized = () => {
      setUser(null);
      setLoading(false);
    };

    window.addEventListener('kyma:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('kyma:unauthorized', handleUnauthorized);
  }, [refreshUser]);

  const login = useCallback(async (payload: LoginPayload) => {
    const response = await apiRequest<LoginResponse>('/login', {
      method: 'POST',
      body: JSON.stringify({ ...payload, device_name: payload.device_name || 'kyma-web-dashboard' }),
    }, false);

    storeToken(response.token);
    setUser(response.user);
    return response.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) await apiRequest<null>('/logout', { method: 'POST' });
    } finally {
      clearToken();
      setUser(null);
    }
  }, []);

  const hasPermission = useCallback((permission: string) => {
    if (!user) return false;
    return user.roles.some((role) => role.permissions?.some((item) => item.name === permission));
  }, [user]);

  const primaryRole = user?.roles?.[0]?.name || 'user';

  const value = useMemo(() => ({
    user,
    loading,
    login,
    logout,
    refreshUser,
    hasPermission,
    primaryRole,
  }), [user, loading, login, logout, refreshUser, hasPermission, primaryRole]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
