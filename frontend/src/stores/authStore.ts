import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '../types/api.types';
import { authApi } from '../api/auth.api';
import { configureApiClient } from '../api/client';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  setAccessToken: (token: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (username, password) => {
        set({ isLoading: true });
        try {
          const data = await authApi.login(username, password);
          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      logout: () => {
        const { refreshToken } = get();
        if (refreshToken) {
          authApi.logout(refreshToken).catch(() => {});
        }
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
      },

      setAccessToken: (token) => set({ accessToken: token }),
    }),
    {
      name: 'builder-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Wire up axios interceptors after store is created
const store = useAuthStore.getState;
configureApiClient({
  getAccessToken: () => store().accessToken,
  getRefreshToken: () => store().refreshToken,
  setAccessToken: (token) => useAuthStore.getState().setAccessToken(token),
  logout: () => useAuthStore.getState().logout(),
});
