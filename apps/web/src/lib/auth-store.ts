'use client';

import { create } from 'zustand';
import type { AuthUser } from '@app/shared-types';
import { api, setAccessToken } from './api';

interface AuthState {
  user: AuthUser | null;
  ready: boolean;
  login: (email: string, password: string, captchaToken?: string) => Promise<void>;
  register: (input: {
    email: string;
    password: string;
    displayName: string;
    countryCode?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  bootstrap: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  ready: false,

  login: async (email, password, captchaToken) => {
    const res = await api<{ accessToken: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, captchaToken }),
    });
    setAccessToken(res.accessToken);
    set({ user: res.user });
  },

  register: async (input) => {
    await api('/auth/register', { method: 'POST', body: JSON.stringify(input) });
  },

  logout: async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    setAccessToken(null);
    set({ user: null });
  },

  // Try to restore a session via the refresh cookie on first load.
  bootstrap: async () => {
    try {
      const me = await api<AuthUser>('/auth/me');
      set({ user: me, ready: true });
    } catch {
      set({ user: null, ready: true });
    }
  },
}));
