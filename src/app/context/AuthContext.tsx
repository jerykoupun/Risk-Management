import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, AuthContextType } from '../types';
import { authApi, AUTH_TOKEN_STORAGE_KEY } from '../services/api';

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const AUTH_USER_STORAGE_KEY = 'siladen_auth_user';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const raw = window.localStorage.getItem(AUTH_USER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const token = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    if (!token) return;

    authApi.me()
      .then(({ user: me }) => {
        setUser(me);
        window.localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(me));
      })
      .catch(() => {
        setUser(null);
        window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
        window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      });
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const { token, user: loggedInUser } = await authApi.login(email, password);
      setUser(loggedInUser);
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
      window.localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(loggedInUser));
      return true;
    } catch {
      setUser(null);
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
  };

  const isAdmin = user?.role === 'admin';
  const isTechnician = user?.role === 'technician';

  return (
    <AuthContext.Provider value={{ user, login, logout, isAdmin, isTechnician }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
