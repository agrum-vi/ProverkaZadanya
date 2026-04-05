import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Teacher } from '../types';
import { authApi } from '../api';

interface AuthContextType {
  teacher: Teacher | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('teacherToken');
    if (storedToken) {
      setToken(storedToken);
      authApi
        .me()
        .then((res) => {
          setTeacher(res.data.teacher);
        })
        .catch(() => {
          localStorage.removeItem('teacherToken');
          setToken(null);
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    setToken(res.data.token);
    setTeacher(res.data.teacher);
    localStorage.setItem('teacherToken', res.data.token);
  }, []);

  const register = useCallback(
    async (email: string, password: string, name: string) => {
      const res = await authApi.register({ email, password, name });
      setToken(res.data.token);
      setTeacher(res.data.teacher);
      localStorage.setItem('teacherToken', res.data.token);
    },
    []
  );

  const logout = useCallback(() => {
    setTeacher(null);
    setToken(null);
    localStorage.removeItem('teacherToken');
  }, []);

  return (
    <AuthContext.Provider
      value={{
        teacher,
        token,
        isLoading,
        login,
        register,
        logout,
        isAuthenticated: !!teacher,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
