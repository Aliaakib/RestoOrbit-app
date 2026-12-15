import { env } from '@/config/env';
import { OPERATIONAL_MODULES } from '@/config/modules';
import { httpClient } from './httpClient';

/**
 * Organization Onboarding service mirroring resto-orbit-backend /api/v1/onboarding.
 */
export const onboardingService = {
  async getModules() {
    if (env.isDemoApiMode) {
      return {
        total: OPERATIONAL_MODULES.length,
        modules: OPERATIONAL_MODULES.map((m, index) => ({
          key: m.key,
          label: m.title,
          description: m.description,
          category: m.category,
          tag: m.category,
          defaultEnabled: m.key !== 'settings_integrations',
          sortOrder: index + 1,
        })),
      };
    }

    const res = await httpClient.get('/onboarding/modules', { requiresAuth: false });
    return res?.data || res;
  },

  async validateStep({ step, data }) {
    if (env.isDemoApiMode) {
      return { step, valid: true, message: 'Step validated' };
    }

    const res = await httpClient.post(
      '/onboarding/validate-step',
      { step, data },
      { requiresAuth: false }
    );
    return res?.data || res;
  },

  async completeOnboarding(payload) {
    if (env.isDemoApiMode) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return {
        token: 'demo-local-session-token',
        user: {
          id: 'USR-DEMO-ADMIN',
          firstName: payload.admin?.firstName || 'Owner',
          lastName: payload.admin?.lastName || 'Admin',
          name: `${payload.admin?.firstName || 'Owner'} ${payload.admin?.lastName || 'Admin'}`.trim(),
          email: payload.admin?.email || 'owner@restoorbit.com',
          phone: payload.admin?.phone || '',
          role: 'admin',
          roleLabel: 'Admin',
        },
        organization: {
          id: 'ORG-DEMO',
          name: payload.organization?.name || 'Demo Org',
          legalName: payload.organization?.legalName || payload.organization?.name || 'Demo Org LLC',
          phone: payload.organization?.phone || '',
        },
        store: {
          id: 'STR-001',
          ...payload.store,
          isPrimary: 1,
          isActive: 1,
        },
        enabledModules: Array.isArray(payload.modules) ? payload.modules : [],
      };
    }

    const res = await httpClient.post('/onboarding/complete', payload, { requiresAuth: false });
    return res?.data || res;
  },
};
