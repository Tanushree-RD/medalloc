'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  AuthUser,
  AUTH_STORAGE_KEY,
  UserRole,
  authenticate,
  authenticateById,
  clearStoredSession,
  getInitials,
  getStoredSession,
  saveSession,
} from '@/lib/auth';

interface LoginResult {
  success: boolean;
  error?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isHydrated: boolean;
  login: (email: string, password: string, role: UserRole) => LoginResult;
  loginAs: (accountId: string) => LoginResult;
  loginWithUser: (authUser: AuthUser) => void;
  logout: () => void;
  updateProfile: (
    patch: Partial<Pick<AuthUser, 'name' | 'phone' | 'city' | 'bloodGroup'>>
  ) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  // Restore the remembered session on first client render.
  useEffect(() => {
    setUser(getStoredSession());
    setIsHydrated(true);
  }, []);

  // Keep multiple tabs in sync (e.g. signing out in one tab).
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorage = (event: StorageEvent) => {
      if (event.key === AUTH_STORAGE_KEY) {
        setUser(getStoredSession());
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const login = useCallback(
    (email: string, password: string, role: UserRole): LoginResult => {
      const result = authenticate(email, password, role);
      if (!result.user) {
        return { success: false, error: result.error };
      }
      saveSession(result.user);
      setUser(result.user);
      return { success: true };
    },
    []
  );

  const loginAs = useCallback((accountId: string): LoginResult => {
    const account = authenticateById(accountId);
    if (!account) {
      return { success: false, error: 'Account not found.' };
    }
    saveSession(account);
    setUser(account);
    return { success: true };
  }, []);

  const loginWithUser = useCallback((authUser: AuthUser) => {
    saveSession(authUser);
    setUser(authUser);
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<Pick<AuthUser, 'name' | 'phone' | 'city' | 'bloodGroup'>>) => {
      setUser((previous) => {
        if (!previous) return previous;
        const next: AuthUser = {
          ...previous,
          ...patch,
          avatarInitials: patch.name ? getInitials(patch.name) : previous.avatarInitials,
        };
        saveSession(next);
        return next;
      });
    },
    []
  );

  const value = useMemo(
    () => ({ user, isHydrated, login, loginAs, loginWithUser, logout, updateProfile }),
    [user, isHydrated, login, loginAs, loginWithUser, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
