import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, registerUnauthorizedHandler } from '../api/client';
import type { AuthResponse } from '../api/client';

interface AuthUser {
  name: string;
  email: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  sessionExpired: boolean;
  login: (email: string, pass: string) => Promise<void>;
  signup: (name: string, email: string, pass: string) => Promise<void>;
  loginWithOAuthData: (token: string, name: string, email: string) => void;
  logout: () => void;
  clearSessionExpired: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('voidkey_token'));
  const [user, setUser] = useState<AuthUser | null>(() => {
    const storedUser = localStorage.getItem('voidkey_user');
    if (storedUser) {
      try {
        return JSON.parse(storedUser);
      } catch {
        return null;
      }
    }
    return null;
  });
  const [sessionExpired, setSessionExpired] = useState<boolean>(false);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      localStorage.removeItem('voidkey_token');
      localStorage.removeItem('voidkey_user');
      setToken(null);
      setUser(null);
      setSessionExpired(true);
    });
  }, []);

  const handleAuthSuccess = (data: AuthResponse) => {
    localStorage.setItem('voidkey_token', data.token);
    const userInfo: AuthUser = { name: data.name, email: data.email };
    localStorage.setItem('voidkey_user', JSON.stringify(userInfo));
    setToken(data.token);
    setUser(userInfo);
    setSessionExpired(false);
  };

  const login = async (email: string, pass: string) => {
    setSessionExpired(false);
    const data = await api.login(email, pass);
    handleAuthSuccess(data);
  };

  const signup = async (name: string, email: string, pass: string) => {
    setSessionExpired(false);
    const data = await api.signup(name, email, pass);
    handleAuthSuccess(data);
  };

  const loginWithOAuthData = (token: string, name: string, email: string) => {
    handleAuthSuccess({ token, name, email });
  };

  const logout = () => {
    localStorage.removeItem('voidkey_token');
    localStorage.removeItem('voidkey_user');
    setToken(null);
    setUser(null);
    setSessionExpired(false);
  };

  const clearSessionExpired = () => {
    setSessionExpired(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        sessionExpired,
        login,
        signup,
        loginWithOAuthData,
        logout,
        clearSessionExpired,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
