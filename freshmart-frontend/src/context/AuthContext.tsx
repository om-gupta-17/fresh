import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '../types';
import { authApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isAdmin: boolean;
  isDelivery: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('currentUser');

    if (savedToken && savedUser && savedUser !== 'undefined' && savedUser !== 'null') {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch (error) {
        console.error('Error parsing saved user:', error);
        localStorage.removeItem('authToken');
        localStorage.removeItem('currentUser');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const result = await authApi.login(email, password);
    
    if (result.success && result.data) {
      setToken(result.data.token);
      setUser(result.data.user);
      localStorage.setItem('authToken', result.data.token);
      localStorage.setItem('currentUser', JSON.stringify(result.data.user));
      return { success: true };
    }
    
    return { success: false, error: result.error || 'Login failed' };
  };

  const register = async (name: string, email: string, password: string) => {
    const result = await authApi.register(name, email, password);
    
    if (result.success && result.data) {
      setToken(result.data.token);
      setUser(result.data.user);
      localStorage.setItem('authToken', result.data.token);
      localStorage.setItem('currentUser', JSON.stringify(result.data.user));
      return { success: true };
    }
    
    return { success: false, error: result.error || 'Registration failed' };
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
  };

  const isAdmin = user?.role === 'admin';
  const isDelivery = user?.role === 'delivery';

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout, isAdmin, isDelivery }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
