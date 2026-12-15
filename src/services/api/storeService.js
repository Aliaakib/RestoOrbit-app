/**
 * Stores Management service mirroring resto-orbit-frontend storeApi.ts.
 * Supports live backend API via httpClient and persistent local Demo mode via AsyncStorage.
 */
import { env } from '@/config/env';
import { MODULE_STATUS } from '@/config/modules';
import { INITIAL_STORES } from '@/data/mockData';
import { asyncStorage } from '@/services/storage/asyncStorage';
import { httpClient } from './httpClient';

const DEMO_STORES_STORAGE_KEY = 'restoorbit.stores.demo_v1';

export const DEFAULT_STORE_SHIFT_SCHEDULE = {
  sunday: { isOpen: false, shift1: { enabled: true, from: '8:00 AM', to: '4:00 PM' }, shift2: { enabled: false, from: '4:00 PM', to: '12:00 AM' } },
  monday: { isOpen: true, shift1: { enabled: true, from: '8:00 AM', to: '4:00 PM' }, shift2: { enabled: true, from: '4:00 PM', to: '12:00 AM' } },
  tuesday: { isOpen: true, shift1: { enabled: true, from: '8:00 AM', to: '4:00 PM' }, shift2: { enabled: true, from: '4:00 PM', to: '12:00 AM' } },
  wednesday: { isOpen: true, shift1: { enabled: true, from: '8:00 AM', to: '4:00 PM' }, shift2: { enabled: true, from: '4:00 PM', to: '12:00 AM' } },
  thursday: { isOpen: true, shift1: { enabled: true, from: '8:00 AM', to: '4:00 PM' }, shift2: { enabled: true, from: '4:00 PM', to: '12:00 AM' } },
  friday: { isOpen: true, shift1: { enabled: true, from: '8:00 AM', to: '4:00 PM' }, shift2: { enabled: true, from: '4:00 PM', to: '12:00 AM' } },
  saturday: { isOpen: true, shift1: { enabled: true, from: '8:00 AM', to: '4:00 PM' }, shift2: { enabled: true, from: '4:00 PM', to: '12:00 AM' } },
};

export const DEFAULT_COIN_CONFIG = [
  { id: 'quarter', category: 'coin', name: 'Quarters · $0.25', rollValue: 10.0, rollLabel: '$10.00 / roll (40 coins)', unit: '25¢', totalChange: 0, minimumLimit: 0 },
  { id: 'dime', category: 'coin', name: 'Dimes · $0.10', rollValue: 5.0, rollLabel: '$5.00 / roll (50 coins)', unit: '10¢', totalChange: 0, minimumLimit: 0 },
  { id: 'nickel', category: 'coin', name: 'Nickels · $0.05', rollValue: 2.0, rollLabel: '$2.00 / roll (40 coins)', unit: '5¢', totalChange: 0, minimumLimit: 0 },
  { id: 'penny', category: 'coin', name: 'Pennies · $0.01', rollValue: 0.5, rollLabel: '$0.50 / roll (50 coins)', unit: '1¢', totalChange: 0, minimumLimit: 0 },
  { id: 'dollar-coin', category: 'coin', name: 'Dollar coins · $1.00', rollValue: 1.0, rollLabel: 'Loose coins only', unit: '$1', totalChange: 0, minimumLimit: 0 },
  { id: 'half-dollar', category: 'coin', name: 'Half dollars · $0.50', rollValue: 0.5, rollLabel: 'Loose coins only', unit: '50¢', totalChange: 0, minimumLimit: 0 },
  { id: 'note-1', category: 'note', name: '$1.00', rollValue: 1.0, rollLabel: '$1.00 / note', unit: '$1', totalChange: 0, minimumLimit: 0 },
  { id: 'note-2', category: 'note', name: '$2.00', rollValue: 2.0, rollLabel: '$2.00 / note', unit: '$2', totalChange: 0, minimumLimit: 0 },
  { id: 'note-5', category: 'note', name: '$5.00', rollValue: 5.0, rollLabel: '$5.00 / note', unit: '$5', totalChange: 0, minimumLimit: 0 },
  { id: 'note-10', category: 'note', name: '$10.00', rollValue: 10.0, rollLabel: '$10.00 / note', unit: '$10', totalChange: 0, minimumLimit: 0 },
  { id: 'note-20', category: 'note', name: '$20.00', rollValue: 20.0, rollLabel: '$20.00 / note', unit: '$20', totalChange: 0, minimumLimit: 0 },
  { id: 'note-50', category: 'note', name: '$50.00', rollValue: 50.0, rollLabel: '$50.00 / note', unit: '$50', totalChange: 0, minimumLimit: 0 },
  { id: 'note-100', category: 'note', name: '$100.00', rollValue: 100.0, rollLabel: '$100.00 / note', unit: '$100', totalChange: 0, minimumLimit: 0 },
];

const DEFAULT_STORE_MODULES = [
  { moduleKey: 'daily_sales', label: 'Daily Sales', description: 'Shift entries, register counts, safe counts & sales summaries', category: 'Operations', tag: 'Operations', isEnabled: 1 },
  { moduleKey: 'pos_orders', label: 'POS & Orders', description: 'Point of sale terminal and order processing', category: 'Operations', tag: 'Operations', isEnabled: 1 },
  { moduleKey: 'cashier', label: 'Cashier', description: 'Cashier operations and drawer management', category: 'Operations', tag: 'Operations', isEnabled: 1 },
  { moduleKey: 'menu_inventory', label: 'Menu & Inventory', description: 'Menu items, pricing, recipes and stock tracking', category: 'Operations', tag: 'Operations', isEnabled: 1 },
  { moduleKey: 'kitchen_display', label: 'Kitchen Display (KDS)', description: 'Live kitchen order routing and prep timers', category: 'Kitchen', tag: 'Kitchen', isEnabled: 1 },
  { moduleKey: 'shift_management', label: 'Shift Management', description: 'Employee shift scheduling and attendance tracking', category: 'Operations', tag: 'Operations', isEnabled: 0 },
  { moduleKey: 'reports_analytics', label: 'Reports & Analytics', description: 'Financial, sales and operational performance reports', category: 'Finance', tag: 'Finance', isEnabled: 1 },
  { moduleKey: 'customers_crm', label: 'Customers CRM', description: 'Customer profiles, loyalty & engagement history', category: 'CRM', tag: 'CRM', isEnabled: 0 },
  { moduleKey: 'users_management', label: 'Users Management', description: 'Branch staff and user role assignment', category: 'Administration', tag: 'Administration', isEnabled: 0 },
  { moduleKey: 'settings_integrations', label: 'Settings & Integrations', description: 'Branch settings and third-party integrations', category: 'Settings', tag: 'Settings', isEnabled: 0 },
];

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

function normalizeDemoStore(s) {
  const isActive = s.isActive !== undefined ? Number(s.isActive) : (s.status === MODULE_STATUS.INACTIVE || s.status === 'inactive' ? 0 : 1);
  return {
    ...s,
    phone: s.phone || s.phoneNumber || '',
    isActive,
    isPrimary: s.isPrimary ?? (s.isHeadquarters ? 1 : 0),
    requireCashier: s.requireCashier !== undefined && s.requireCashier !== null ? Boolean(s.requireCashier) : true,
    status: isActive === 1 ? 'active' : 'inactive',
    statusLabel: isActive === 1 ? 'Active' : 'Inactive',
    shiftSchedule: s.shiftSchedule || DEFAULT_STORE_SHIFT_SCHEDULE,
    changeConfig: Array.isArray(s.changeConfig) ? s.changeConfig : DEFAULT_COIN_CONFIG,
    modules: Array.isArray(s.modules) ? s.modules : ['daily_sales', 'pos_orders', 'cashier'],
  };
}

async function getDemoStores() {
  const stored = await asyncStorage.getJson(DEMO_STORES_STORAGE_KEY, null);
  if (Array.isArray(stored)) {
    return stored.map(normalizeDemoStore);
  }
  const seeded = INITIAL_STORES.map(normalizeDemoStore);
  await asyncStorage.setJson(DEMO_STORES_STORAGE_KEY, seeded);
  return seeded;
}

export const storeService = {
  async getStores(params = {}) {
    if (!env.isDemoApiMode) {
      const query = buildQueryString({
        search: params.search || undefined,
        status: params.status && params.status !== 'all' && params.status !== 'All' ? params.status : undefined,
        page: params.page ?? 1,
        limit: params.limit ?? 50,
        sortBy: params.sortBy || 'name',
        sortOrder: params.sortOrder || 'asc',
      });
      const res = await httpClient.get(`/stores${query}`);
      return res?.data || res;
    }

    const all = await getDemoStores();
    const q = String(params.search || '').trim().toLowerCase();
    const statusFilter = params.status && params.status !== 'all' && params.status !== 'All' ? params.status.toLowerCase() : null;

    const filtered = all.filter((s) => {
      if (statusFilter === 'active' && s.isActive !== 1) return false;
      if (statusFilter === 'inactive' && s.isActive !== 0) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        String(s.code).toLowerCase().includes(q) ||
        (s.address || '').toLowerCase().includes(q) ||
        (s.city || '').toLowerCase().includes(q)
      );
    });

    const activeStores = all.filter((s) => s.isActive === 1).length;
    return {
      stores: filtered,
      stats: { totalStores: all.length, activeStores, inactiveStores: all.length - activeStores },
      pagination: { totalRecords: filtered.length, totalPages: 1, currentPage: 1, limit: 50 },
    };
  },

  async createStore(payload) {
    if (!env.isDemoApiMode) {
      return await httpClient.post('/stores', payload);
    }

    const all = await getDemoStores();
    const newStore = normalizeDemoStore({
      id: `STR-${Date.now()}`,
      ...payload,
      isActive: payload.isActive ?? 1,
    });
    const next = [newStore, ...all];
    await asyncStorage.setJson(DEMO_STORES_STORAGE_KEY, next);
    return { success: true, message: 'Store created successfully', data: newStore };
  },

  async updateStore(id, payload) {
    if (!env.isDemoApiMode) {
      return await httpClient.put(`/stores/${id}`, payload);
    }

    const all = await getDemoStores();
    const next = all.map((s) => (s.id === id ? normalizeDemoStore({ ...s, ...payload }) : s));
    await asyncStorage.setJson(DEMO_STORES_STORAGE_KEY, next);
    return { success: true, message: 'Store updated successfully' };
  },

  async changeStoreStatus(id, isActive) {
    const numeric = isActive === 1 || isActive === true || isActive === 'active' ? 1 : 0;
    const status = numeric === 1 ? 'active' : 'inactive';
    if (!env.isDemoApiMode) {
      return await httpClient.patch(`/stores/${id}/status`, { isActive: numeric, status });
    }

    const all = await getDemoStores();
    const next = all.map((s) => (s.id === id ? normalizeDemoStore({ ...s, isActive: numeric, status }) : s));
    await asyncStorage.setJson(DEMO_STORES_STORAGE_KEY, next);
    return { success: true, message: `Store status changed to ${status}` };
  },

  async getStoreModules(id) {
    if (!env.isDemoApiMode) {
      const res = await httpClient.get(`/stores/${id}/modules`);
      return res?.data || res;
    }

    const all = await getDemoStores();
    const store = all.find((s) => s.id === id);
    const enabledSet = new Set(store?.modules || ['daily_sales', 'pos_orders', 'cashier']);
    const modules = DEFAULT_STORE_MODULES.map((m) => ({
      ...m,
      isEnabled: enabledSet.has(m.moduleKey) ? 1 : 0,
    }));
    const grantedModules = modules.filter((m) => m.isEnabled === 1).length;
    return {
      modules,
      meta: { totalModules: modules.length, grantedModules },
    };
  },

  async updateStoreModules(id, modules) {
    const moduleKeys = Array.isArray(modules)
      ? modules.map((m) => (typeof m === 'string' ? m : m.moduleKey))
      : [];
    if (!env.isDemoApiMode) {
      return await httpClient.put(`/stores/${id}/modules`, { modules: moduleKeys });
    }

    const all = await getDemoStores();
    const next = all.map((s) => (s.id === id ? { ...s, modules: moduleKeys } : s));
    await asyncStorage.setJson(DEMO_STORES_STORAGE_KEY, next);
    return { success: true, message: 'Store modules updated successfully' };
  },

  async updateStoreShiftTiming(id, shiftSchedule) {
    if (!env.isDemoApiMode) {
      try {
        return await httpClient.put(`/stores/${id}/shift-timing`, { shiftSchedule });
      } catch (err) {
        if (err?.status === 404) {
          return await httpClient.put(`/stores/${id}`, { shiftSchedule });
        }
        throw err;
      }
    }

    const all = await getDemoStores();
    const next = all.map((s) => (s.id === id ? { ...s, shiftSchedule } : s));
    await asyncStorage.setJson(DEMO_STORES_STORAGE_KEY, next);
    return { success: true, message: 'Shift timings updated successfully' };
  },

  async getStoreChangeConfig(id) {
    if (!env.isDemoApiMode) {
      const res = await httpClient.get(`/stores/${id}/change-config`);
      return res?.data || res;
    }

    const all = await getDemoStores();
    const store = all.find((s) => s.id === id);
    return { items: store?.changeConfig || DEFAULT_COIN_CONFIG };
  },

  async updateStoreChangeConfig(id, items) {
    if (!env.isDemoApiMode) {
      return await httpClient.put(`/stores/${id}/change-config`, { items });
    }

    const all = await getDemoStores();
    const next = all.map((s) => (s.id === id ? { ...s, changeConfig: items } : s));
    await asyncStorage.setJson(DEMO_STORES_STORAGE_KEY, next);
    return { success: true, message: 'Coin & change configuration saved successfully' };
  },

  async deleteStore(id) {
    if (!env.isDemoApiMode) {
      return await httpClient.delete(`/stores/${id}`);
    }
    const all = await getDemoStores();
    const next = all.filter((s) => s.id !== id);
    await asyncStorage.setJson(DEMO_STORES_STORAGE_KEY, next);
    return { success: true, message: 'Store deleted successfully' };
  },
};
