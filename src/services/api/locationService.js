import { env } from '@/config/env';
import { httpClient } from './httpClient';

const FALLBACK_COUNTRIES = [
  { name: 'United States', iso2: 'US', iso3: 'USA' },
  { name: 'Canada', iso2: 'CA', iso3: 'CAN' },
  { name: 'United Kingdom', iso2: 'GB', iso3: 'GBR' },
  { name: 'Australia', iso2: 'AU', iso3: 'AUS' },
  { name: 'India', iso2: 'IN', iso3: 'IND' },
];

/**
 * Location lookup service mirroring resto-orbit-backend /api/v1/locations.
 */
export const locationService = {
  async getCountries(search = '') {
    if (env.isDemoApiMode) {
      const q = search.trim().toLowerCase();
      const filtered = q
        ? FALLBACK_COUNTRIES.filter((c) => c.name.toLowerCase().includes(q))
        : FALLBACK_COUNTRIES;
      return { countries: filtered, total: filtered.length };
    }

    const qs = new URLSearchParams();
    if (search && search.trim()) qs.append('search', search.trim());
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await httpClient.get(`/locations/countries${query}`, { requiresAuth: false });
    return res?.data || res;
  },

  async getStates({ country, search = '' }) {
    if (!country) return { states: [], hasStates: false, total: 0 };
    if (env.isDemoApiMode) {
      return { country, states: [], hasStates: false, total: 0 };
    }

    const qs = new URLSearchParams({ country: String(country).trim() });
    if (search && search.trim()) qs.append('search', search.trim());
    const res = await httpClient.get(`/locations/states?${qs.toString()}`, { requiresAuth: false });
    return res?.data || res;
  },

  async getCities({ country, state = '', search = '' }) {
    if (!country) return { cities: [], total: 0 };
    if (env.isDemoApiMode) {
      return { country, state, cities: [], total: 0 };
    }

    const qs = new URLSearchParams({ country: String(country).trim() });
    if (state && state.trim()) qs.append('state', state.trim());
    if (search && search.trim()) qs.append('search', search.trim());
    const res = await httpClient.get(`/locations/cities?${qs.toString()}`, { requiresAuth: false });
    return res?.data || res;
  },
};
