import React, { createContext, useContext, useState, useEffect } from 'react';
import { AccountRole, AuthResponse } from '../types';
import { authApi, RegisterInput } from '../api/authApi';

interface AuthContextType {
  user: AuthResponse | null;
  token: string | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (data: Omit<RegisterInput, 'password'> & { pass: string }) => Promise<void>;
  logout: () => void;
  hasRole: (roles: AccountRole[]) => boolean;
  isOfficer: boolean;
  /** Reload who is signed in (after a profile photo change, for example). */
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthResponse | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('auth_token'));
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchMe = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const authRes = await authApi.getCurrentUser();
        setUser(authRes);
      } catch (err) {
        console.error('Failed to restore session:', err);
        localStorage.removeItem('auth_token');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchMe();

    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [token]);

  const login = async (email: string, pass: string) => {
    setLoading(true);
    try {
      const cleanEmail = email.trim();
      const authRes = await authApi.login(cleanEmail, pass);
      localStorage.setItem('auth_token', authRes.token);
      setToken(authRes.token);
      setUser(authRes);
    } finally {
      setLoading(false);
    }
  };

  const register = async (data: Omit<RegisterInput, 'password'> & { pass: string }) => {
    setLoading(true);
    try {
      // The server signs the new member in and returns a token, so there is no second login call.
      const authRes = await authApi.register({ ...data, password: data.pass });
      localStorage.setItem('auth_token', authRes.token);
      setToken(authRes.token);
      setUser(authRes);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('auth_token');
    setToken(null);
    setUser(null);
  };

  const hasRole = (roles: AccountRole[]) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  const isOfficer = hasRole(['ADMIN', 'PRESIDENT', 'OFFICER']);

  const refreshUser = async () => {
    try {
      setUser(await authApi.getCurrentUser());
    } catch {
      /* keep what we have; the next request will show a real error */
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, hasRole, isOfficer, refreshUser }}>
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
