import { env } from '@/config/env';
import { INITIAL_ORGANIZATION, INITIAL_STORES } from '@/data/mockData';
import { httpClient } from './httpClient';

/**
 * Organization Profile service mirroring resto-orbit-backend /api/v1/organizations.
 */
export const organizationService = {
  async getMyOrganization() {
    if (env.isDemoApiMode) {
      return INITIAL_ORGANIZATION;
    }

    const res = await httpClient.get('/organizations/me');
    return res?.data || res;
  },

  async updateMyOrganization(payload) {
    if (env.isDemoApiMode) {
      return {
        ...INITIAL_ORGANIZATION,
        ...payload,
      };
    }

    const res = await httpClient.put('/organizations/me', payload);
    return res?.data || res;
  },

  async getMyOrganizationStores() {
    if (env.isDemoApiMode) {
      return INITIAL_STORES;
    }

    const res = await httpClient.get('/organizations/me/stores');
    return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
  },
};
