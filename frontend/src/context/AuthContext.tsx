/**
 * Authentication context managing JWT storage, role flags, Guest mode, and session lifecycle.
 */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/authApi';
import { RegisterRequest, UserInfo } from '../types';

interface AuthContextValue {
  user: UserInfo | null;
  token: string | null;
  isGuest: boolean;
  isAuthenticated: boolean;
  isCustomer: boolean;
  isAdmin: boolean;
  isClerk: boolean;
  isStaff: boolean;
  loading: boolean;
  login: (userIdOrEmail: string, password: string) => Promise<UserInfo>;
  register: (payload: RegisterRequest) => Promise<UserInfo>;
  continueAsGuest: () => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredUser(): UserInfo | null {
  try {
    const raw = localStorage.getItem('jetly_user');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserInfo;
    if (!parsed || typeof parsed.userId !== 'string' || !Array.isArray(parsed.roles)) {
      localStorage.removeItem('jetly_user');
      return null;
    }
    return parsed;
  } catch {
    localStorage.removeItem('jetly_user');
    localStorage.removeItem('jetly_token');
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserInfo | null>(readStoredUser);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('jetly_token'));
  const [isGuest, setIsGuest] = useState<boolean>(() => localStorage.getItem('jetly_guest') === 'true');
  const [loading, setLoading] = useState<boolean>(false);

  const clearAuthStorage = useCallback(() => {
    localStorage.removeItem('jetly_token');
    localStorage.removeItem('jetly_user');
    localStorage.removeItem('jetly_guest');
    sessionStorage.clear();
  }, []);

  const persistAuth = useCallback((newToken: string, newUser: UserInfo) => {
    localStorage.setItem('jetly_token', newToken);
    localStorage.setItem('jetly_user', JSON.stringify(newUser));
    localStorage.removeItem('jetly_guest');
    setToken(newToken);
    setUser(newUser);
    setIsGuest(false);
  }, []);

  const logout = useCallback(() => {
    clearAuthStorage();
    setToken(null);
    setUser(null);
    setIsGuest(false);
  }, [clearAuthStorage]);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem('jetly_token')) return;
    try {
      const me = await authApi.me();
      setUser(me);
      localStorage.setItem('jetly_user', JSON.stringify(me));
    } catch {
      logout();
    }
  }, [logout]);

  useEffect(() => {
    if (token && !user) {
      setLoading(true);
      refreshUser().finally(() => setLoading(false));
    }
  }, [token, user, refreshUser]);

  const login = async (userIdOrEmail: string, password: string): Promise<UserInfo> => {
    const res = await authApi.login(userIdOrEmail, password);
    persistAuth(res.token, res.user);
    return res.user;
  };

  const register = async (payload: RegisterRequest): Promise<UserInfo> => {
    const res = await authApi.register(payload);
    persistAuth(res.token, res.user);
    return res.user;
  };

  const continueAsGuest = () => {
    clearAuthStorage();
    localStorage.setItem('jetly_guest', 'true');
    setToken(null);
    setUser(null);
    setIsGuest(true);
  };

  const roles = Array.isArray(user?.roles) ? user.roles : [];
  const isCustomer = roles.includes('Customer');
  const isAdmin = roles.includes('Administrator');
  const isClerk = roles.includes('Clerk');

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isGuest,
        isAuthenticated: Boolean(token && user),
        isCustomer,
        isAdmin,
        isClerk,
        isStaff: isAdmin || isClerk,
        loading,
        login,
        register,
        continueAsGuest,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
