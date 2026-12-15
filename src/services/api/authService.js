import { env } from '@/config/env';
import { httpClient } from './httpClient';

function unwrapAuthPayload(res) {
  const data = res?.data && typeof res.data === 'object' ? res.data : res;
  if (!data || typeof data !== 'object') {
    return null;
  }

  const token = data.token || data.accessToken || null;
  return {
    ...data,
    token,
    accessToken: token,
  };
}

/**
 * Authentication domain service.
 * Mirrors resto-orbit-backend /api/v1/auth endpoints.
 */
export const authService = {
  async signIn({ email, password }) {
    if (env.isDemoApiMode) {
      await new Promise((resolve) => setTimeout(resolve, 400));

      return {
        token: 'demo-local-session-token',
        accessToken: 'demo-local-session-token',
        user: {
          id: 'USR-001',
          name: 'Sarah Jenkins',
          firstName: 'Sarah',
          lastName: 'Jenkins',
          email: email.trim().toLowerCase(),
          role: 'admin',
          roleLabel: 'Admin',
          storeName: 'Downtown Bistro (Main)',
        },
        enabledModules: [
          'daily_sales',
          'stores_management',
          'users_management',
          'cashier',
          'pos_orders',
          'kitchen_display',
          'menu_inventory',
          'reports_analytics',
        ],
      };
    }

    const res = await httpClient.post(
      '/auth/login',
      { email: email.trim().toLowerCase(), password },
      { requiresAuth: false }
    );
    return unwrapAuthPayload(res);
  },

  async requestPasswordReset({ email }) {
    if (env.isDemoApiMode) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      return {
        message: 'Password reset instructions have been sent.',
      };
    }

    const res = await httpClient.post(
      '/auth/forgot-password',
      { email: email.trim().toLowerCase() },
      { requiresAuth: false }
    );
    return res?.data || res;
  },

  async verifyResetToken(token) {
    if (env.isDemoApiMode) {
      return { valid: true, email: 'demo@restoorbit.com', firstName: 'Demo', lastName: 'User' };
    }

    const qs = new URLSearchParams({ token: String(token || '').trim() }).toString();
    const res = await httpClient.get(`/auth/verify-reset-token?${qs}`, {
      requiresAuth: false,
      disableDedupe: true,
    });
    return res?.data || res;
  },

  async resetPassword({ token, password, confirmPassword }) {
    if (env.isDemoApiMode) {
      return { success: true, message: 'Password reset successfully.' };
    }

    const res = await httpClient.post(
      '/auth/reset-password',
      { token: String(token || '').trim(), password, confirmPassword },
      { requiresAuth: false }
    );
    return res?.data || res;
  },

  async getCurrentUser() {
    if (env.isDemoApiMode) {
      return null;
    }

    const res = await httpClient.get('/auth/me', { disableDedupe: true });
    return unwrapAuthPayload(res);
  },

  async signOut() {
    if (env.isDemoApiMode) {
      return;
    }

    await httpClient.post('/auth/logout');
  },
};
