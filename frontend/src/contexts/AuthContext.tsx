import { createContext, useState, useEffect } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import axios from 'axios';
import type { User } from '../types';
import { notificationApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  loading: boolean;
  unreadNotificationCount: number;
  refreshUnreadNotificationCount: () => Promise<void>;
  setUnreadNotificationCount: Dispatch<SetStateAction<number>>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  const refreshUnreadNotificationCount = async () => {
    const token = localStorage.getItem('token');

    if (!token) {
      setUnreadNotificationCount(0);
      return;
    }

    try {
      const response = await notificationApi.getUnreadCount();
      setUnreadNotificationCount(response.data.data.unreadCount);
    } catch (error) {
      console.error('获取未读通知数失败:', error);
    }
  };

  useEffect(() => {
    // 从 localStorage 读取 token
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        // 设置 axios 默认 header
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        refreshUnreadNotificationCount();
      } catch (error) {
        console.error('解析用户信息失败:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUnreadNotificationCount(0);
      }
    }

    setLoading(false);
  }, []);

  const login = (token: string, userData: User) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(userData);
    setTimeout(() => {
      refreshUnreadNotificationCount();
    }, 0);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
    setUnreadNotificationCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        logout,
        loading,
        unreadNotificationCount,
        refreshUnreadNotificationCount,
        setUnreadNotificationCount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
