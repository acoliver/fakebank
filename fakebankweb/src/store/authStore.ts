import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, AuthToken } from '@/types';

interface AuthState {
  user: User | null;
  token: AuthToken | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: AuthToken) => void;
  clearAuth: () => void;
  updateUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      
      setAuth: (user, token) => set({
        user,
        token,
        isAuthenticated: true
      }),
      
      clearAuth: () => set({
        user: null,
        token: null,
        isAuthenticated: false
      }),
      
      updateUser: (user) => set((state) => ({
        ...state,
        user
      }))
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
);