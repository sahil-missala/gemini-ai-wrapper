'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AuthUser, SignInInput, SignUpInput } from '@/types/auth';

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: (input: SignInInput) => Promise<{ success: boolean; error?: string }>;
  signUp: (input: SignUpInput) => Promise<{ success: boolean; error?: string }>;
  loginAsGuest: () => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const text = await res.text();
        if (text) {
          try {
            const data = JSON.parse(text);
            setUser(data.user || null);
          } catch {
            setUser(null);
          }
        } else {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const signIn = async (input: SignInInput) => {
    try {
      const res = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      const text = await res.text();
      let data: { success?: boolean; user?: AuthUser; error?: string } = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        return {
          success: false,
          error: `Server error (${res.status}): ${text.slice(0, 100) || res.statusText}`,
        };
      }

      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to sign in' };
      }

      if (data.user) {
        setUser(data.user);
      }
      return { success: true };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error during sign in',
      };
    }
  };

  const signUp = async (input: SignUpInput) => {
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      const text = await res.text();
      let data: { success?: boolean; user?: AuthUser; error?: string } = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        return {
          success: false,
          error: `Server error (${res.status}): ${text.slice(0, 100) || res.statusText}`,
        };
      }

      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to sign up' };
      }

      if (data.user) {
        setUser(data.user);
      }
      return { success: true };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error during sign up',
      };
    }
  };

  const loginAsGuest = async () => {
    try {
      const res = await fetch('/api/auth/guest', { method: 'POST' });
      const text = await res.text();
      let data: { success?: boolean; user?: AuthUser; error?: string } = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        return {
          success: false,
          error: `Server error (${res.status}): ${text.slice(0, 100) || res.statusText}`,
        };
      }

      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to start guest session' };
      }

      if (data.user) {
        setUser(data.user);
      }
      return { success: true };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Network error during guest login',
      };
    }
  };

  const signOut = async () => {
    try {
      await fetch('/api/auth/signout', { method: 'POST' });
    } catch (err) {
      console.error('Sign out error:', err);
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        signIn,
        signUp,
        loginAsGuest,
        signOut,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
