/**
 * Cashier Management service mirroring resto-orbit-frontend cashierService.ts.
 * Supports live backend API via httpClient and persistent local Demo mode via AsyncStorage.
 */
import { env } from '@/config/env';
import { MODULE_STATUS } from '@/config/modules';
import { INITIAL_CASHIERS } from '@/data/mockData';
import { asyncStorage } from '@/services/storage/asyncStorage';
import { httpClient } from './httpClient';

const DEMO_CASHIERS_STORAGE_KEY = 'restoorbit.cashiers.demo_v1';

function buildQueryString(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      qs.append(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function normalizeDemoCashier(c) {
  const parts = String(c.name || '').trim().split(/\s+/);
  const firstName = c.firstName || parts[0] || '';
  const lastName = c.lastName || parts.slice(1).join(' ') || '';
  const isActive = c.isActive !== undefined ? Number(c.isActive) : (c.status === MODULE_STATUS.INACTIVE || c.status === 'inactive' ? 0 : 1);

  return {
    ...c,
    firstName,
    lastName,
    name: c.name || `${firstName} ${lastName}`.trim(),
    email: c.email || '',
    phone: c.phone || c.phoneNumber || '',
    phoneNumber: c.phoneNumber || c.phone || '',
    isActive,
    status: isActive === 1 ? 'active' : 'inactive',
    statusLabel: isActive === 1 ? 'Active' : 'Inactive',
  };
}

async function getDemoCashiers() {
  const stored = await asyncStorage.getJson(DEMO_CASHIERS_STORAGE_KEY, null);
  if (Array.isArray(stored)) {
    return stored.map(normalizeDemoCashier);
  }
  const seeded = INITIAL_CASHIERS.map(normalizeDemoCashier);
  await asyncStorage.setJson(DEMO_CASHIERS_STORAGE_KEY, seeded);
  return seeded;
}

export const cashierService = {
  async getCashiers(params = {}) {
    if (!env.isDemoApiMode) {
      const query = buildQueryString({
        search: params.search || undefined,
        status: params.status && params.status !== 'all' && params.status !== 'All' ? params.status : undefined,
        page: params.page ?? 1,
        limit: params.limit ?? 50,
        sortBy: params.sortBy || 'name',
        sortOrder: params.sortOrder || 'asc',
      });
      const res = await httpClient.get(`/cashiers${query}`);
      return res?.data || res;
    }

    const all = await getDemoCashiers();
    const q = String(params.search || '').trim().toLowerCase();
    const statusFilter = params.status && params.status !== 'all' && params.status !== 'All' ? params.status.toLowerCase() : null;

    const filtered = all.filter((c) => {
      if (statusFilter === 'active' && c.isActive !== 1) return false;
      if (statusFilter === 'inactive' && c.isActive !== 0) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.terminalId || '').toLowerCase().includes(q) ||
        (c.storeName || '').toLowerCase().includes(q)
      );
    });

    const activeCashiers = all.filter((c) => c.isActive === 1).length;
    return {
      cashiers: filtered,
      stats: { totalCashiers: all.length, activeCashiers, inactiveCashiers: all.length - activeCashiers },
      pagination: { totalRecords: filtered.length, totalPages: 1, currentPage: 1, limit: 50 },
    };
  },

  async createCashier(payload) {
    if (!env.isDemoApiMode) {
      return await httpClient.post('/cashiers', payload);
    }

    const all = await getDemoCashiers();
    const created = normalizeDemoCashier({
      id: `CSH-${Date.now()}`,
      ...payload,
      name: `${payload.firstName} ${payload.lastName}`.trim(),
      isActive: payload.isActive ?? 1,
    });
    const next = [created, ...all];
    await asyncStorage.setJson(DEMO_CASHIERS_STORAGE_KEY, next);
    return { success: true, message: 'Cashier added successfully', data: created };
  },

  async updateCashier(id, payload) {
    if (!env.isDemoApiMode) {
      return await httpClient.put(`/cashiers/${id}`, payload);
    }

    const all = await getDemoCashiers();
    const next = all.map((c) => {
      if (c.id !== id) return c;
      return normalizeDemoCashier({
        ...c,
        ...payload,
        name: `${payload.firstName ?? c.firstName} ${payload.lastName ?? c.lastName}`.trim(),
      });
    });
    await asyncStorage.setJson(DEMO_CASHIERS_STORAGE_KEY, next);
    return { success: true, message: 'Cashier updated successfully' };
  },

  async changeCashierStatus(id, isActive) {
    const numeric = isActive === 1 || isActive === true || isActive === 'active' ? 1 : 0;
    const status = numeric === 1 ? 'active' : 'inactive';
    if (!env.isDemoApiMode) {
      return await httpClient.patch(`/cashiers/${id}/status`, { isActive: numeric, status });
    }

    const all = await getDemoCashiers();
    const next = all.map((c) => (c.id === id ? normalizeDemoCashier({ ...c, isActive: numeric, status }) : c));
    await asyncStorage.setJson(DEMO_CASHIERS_STORAGE_KEY, next);
    return { success: true, message: `Cashier status changed to ${status}` };
  },

  async deleteCashier(id) {
    if (!env.isDemoApiMode) {
      return await httpClient.delete(`/cashiers/${id}`);
    }
    const all = await getDemoCashiers();
    const next = all.filter((c) => c.id !== id);
    await asyncStorage.setJson(DEMO_CASHIERS_STORAGE_KEY, next);
    return { success: true, message: 'Cashier deleted successfully' };
  },
};
