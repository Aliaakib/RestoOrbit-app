/**
 * Users Management service mirroring resto-orbit-frontend userService.ts.
 * Supports live backend API via httpClient and persistent local Demo mode via AsyncStorage.
 */
import { env } from '@/config/env';
import { MODULE_STATUS, USER_ROLES } from '@/config/modules';
import { INITIAL_STORES, INITIAL_USERS } from '@/data/mockData';
import { asyncStorage } from '@/services/storage/asyncStorage';
import { httpClient } from './httpClient';

const DEMO_USERS_STORAGE_KEY = 'restoorbit.users.demo_v1';

const DEFAULT_ROLES = [
  { value: 'admin', label: 'Admin', badgeLabel: 'Admin', description: 'Full system & store management access' },
  { value: 'area_manager', label: 'Area Manager', badgeLabel: 'Area Mgr', description: 'Multi-store regional oversight' },
  { value: 'general_manager', label: 'General Manager', badgeLabel: 'GM', description: 'Full branch operations & staff oversight' },
  { value: 'manager', label: 'Manager', badgeLabel: 'Manager', description: 'Store operations & shift management' },
  { value: 'office_assistant', label: 'Office Assistant', badgeLabel: 'Assistant', description: 'Administrative, clerical & back-office support' },
  { value: 'staff', label: 'Staff', badgeLabel: 'Staff', description: 'Standard branch staff access' },
];

const DEFAULT_MODULES = [
  { moduleKey: 'daily_sales', label: 'Daily Sales', description: 'Shift entries, register counts, safe counts & sales summaries', category: 'Operations', tag: 'Operations', isEnabled: 1 },
  { moduleKey: 'stores_management', label: 'Stores Management', description: 'Manage store branches, codes, shift schedules & configurations', category: 'Administration', tag: 'Administration', isEnabled: 0 },
  { moduleKey: 'users_management', label: 'Users Management', description: 'Manage employee accounts, roles & store assignments', category: 'Administration', tag: 'Administration', isEnabled: 0 },
  { moduleKey: 'cashier', label: 'Cashier', description: 'Manage cashier staff directory and POS terminal access', category: 'Operations', tag: 'Operations', isEnabled: 1 },
  { moduleKey: 'pos_orders', label: 'POS & Orders', description: 'Point of sale terminal and order processing', category: 'Operations', tag: 'Operations', isEnabled: 1 },
  { moduleKey: 'menu_inventory', label: 'Menu & Inventory', description: 'Menu items, pricing, recipes and stock tracking', category: 'Operations', tag: 'Operations', isEnabled: 0 },
  { moduleKey: 'kitchen_display', label: 'Kitchen Display (KDS)', description: 'Live kitchen order routing and prep timers', category: 'Kitchen', tag: 'Kitchen', isEnabled: 0 },
  { moduleKey: 'shift_management', label: 'Shift Management', description: 'Employee shift scheduling and attendance tracking', category: 'Operations', tag: 'Operations', isEnabled: 0 },
  { moduleKey: 'reports_analytics', label: 'Reports & Analytics', description: 'Financial, sales and operational performance reports', category: 'Finance', tag: 'Finance', isEnabled: 0 },
  { moduleKey: 'customers_crm', label: 'Customers CRM', description: 'Customer profiles, loyalty & engagement history', category: 'CRM', tag: 'CRM', isEnabled: 0 },
  { moduleKey: 'settings_integrations', label: 'Settings & Integrations', description: 'System configuration and third-party integrations', category: 'Settings', tag: 'Settings', isEnabled: 0 },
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

function normalizeDemoUser(u) {
  const parts = String(u.name || '').trim().split(/\s+/);
  const firstName = u.firstName || parts[0] || '';
  const lastName = u.lastName || parts.slice(1).join(' ') || '';
  const isActive = u.isActive !== undefined ? Number(u.isActive) : (u.status === MODULE_STATUS.INACTIVE || u.status === 'inactive' ? 0 : 1);
  const stores = Array.isArray(u.assignedStores) && u.assignedStores.length > 0
    ? u.assignedStores
    : u.storeName
      ? [{ id: u.storeId || 'STR-001', name: u.storeName, code: u.storeCode || '10101' }]
      : [];

  return {
    ...u,
    firstName,
    lastName,
    name: u.name || `${firstName} ${lastName}`.trim(),
    phone: u.phone || u.phoneNumber || '',
    phoneDisplay: u.phone || u.phoneNumber || '—',
    role: String(u.role || USER_ROLES.STAFF).toLowerCase().replace(/[\s-]+/g, '_'),
    roleLabel: u.roleLabel || u.role || 'Staff',
    roleBadgeLabel: u.roleBadgeLabel || u.role || 'Staff',
    isActive,
    status: isActive === 1 ? 'active' : 'inactive',
    statusLabel: isActive === 1 ? 'Active' : 'Inactive',
    assignedStores: stores,
    assignedStoreIds: stores.map((s) => s.id),
    assignedStore: stores[0] || null,
    assignedStoreDisplay: stores.length > 0 ? stores.map((s) => (s.code ? `${s.name} (${s.code})` : s.name)).join(', ') : 'All Branches / Unassigned',
    modules: Array.isArray(u.modules) ? u.modules : ['daily_sales', 'pos_orders', 'cashier'],
  };
}

async function getDemoUsers() {
  const stored = await asyncStorage.getJson(DEMO_USERS_STORAGE_KEY, null);
  if (Array.isArray(stored)) {
    return stored.map(normalizeDemoUser);
  }
  const seeded = INITIAL_USERS.map(normalizeDemoUser);
  await asyncStorage.setJson(DEMO_USERS_STORAGE_KEY, seeded);
  return seeded;
}

export const userService = {
  async getUsers(params = {}) {
    if (!env.isDemoApiMode) {
      const query = buildQueryString({
        search: params.search || undefined,
        role: params.role && params.role !== 'all' && params.role !== 'All' ? params.role : undefined,
        status: params.status && params.status !== 'all' && params.status !== 'All' ? params.status : undefined,
        storeId: params.storeId || undefined,
        page: params.page ?? 1,
        limit: params.limit ?? 50,
        sortBy: params.sortBy || 'name',
        sortOrder: params.sortOrder || 'asc',
      });
      const res = await httpClient.get(`/users${query}`);
      return res?.data || res;
    }

    const all = await getDemoUsers();
    const q = String(params.search || '').trim().toLowerCase();
    const roleFilter = params.role && params.role !== 'all' && params.role !== 'All' ? params.role.toLowerCase() : null;
    const statusFilter = params.status && params.status !== 'all' && params.status !== 'All' ? params.status.toLowerCase() : null;

    const filtered = all.filter((u) => {
      if (roleFilter && u.role !== roleFilter && !u.roleLabel.toLowerCase().includes(roleFilter)) return false;
      if (statusFilter === 'active' && u.isActive !== 1) return false;
      if (statusFilter === 'inactive' && u.isActive !== 0) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.assignedStoreDisplay || '').toLowerCase().includes(q)
      );
    });

    const activeUsers = all.filter((u) => u.isActive === 1).length;
    return {
      users: filtered,
      stats: { totalUsers: all.length, activeUsers, inactiveUsers: all.length - activeUsers },
      pagination: { totalRecords: filtered.length, totalPages: 1, currentPage: 1, limit: 50 },
    };
  },

  async createUser(payload) {
    if (!env.isDemoApiMode) {
      return await httpClient.post('/users', payload);
    }

    const all = await getDemoUsers();
    const storeIds = Array.isArray(payload.storeIds) ? payload.storeIds : payload.storeId ? [payload.storeId] : [];
    const matchedStores = INITIAL_STORES.filter((s) => storeIds.includes(s.id)).map((s) => ({
      id: s.id,
      name: s.name,
      code: s.code,
    }));
    const newUser = normalizeDemoUser({
      id: `USR-${Date.now()}`,
      ...payload,
      name: `${payload.firstName} ${payload.lastName}`.trim(),
      assignedStores: matchedStores,
      isActive: payload.isActive ?? 1,
    });
    const next = [newUser, ...all];
    await asyncStorage.setJson(DEMO_USERS_STORAGE_KEY, next);
    return { success: true, message: 'User created successfully', data: { user: newUser } };
  },

  async updateUser(id, payload) {
    if (!env.isDemoApiMode) {
      return await httpClient.put(`/users/${id}`, payload);
    }

    const all = await getDemoUsers();
    const storeIds = Array.isArray(payload.storeIds) ? payload.storeIds : payload.storeId ? [payload.storeId] : undefined;
    const matchedStores = storeIds
      ? INITIAL_STORES.filter((s) => storeIds.includes(s.id)).map((s) => ({ id: s.id, name: s.name, code: s.code }))
      : undefined;

    const next = all.map((u) => {
      if (u.id !== id) return u;
      return normalizeDemoUser({
        ...u,
        ...payload,
        name: `${payload.firstName ?? u.firstName} ${payload.lastName ?? u.lastName}`.trim(),
        ...(matchedStores !== undefined && { assignedStores: matchedStores }),
      });
    });
    await asyncStorage.setJson(DEMO_USERS_STORAGE_KEY, next);
    return { success: true, message: 'User updated successfully' };
  },

  async changeUserStatus(id, isActive) {
    const numeric = isActive === 1 || isActive === true || isActive === 'active' ? 1 : 0;
    const status = numeric === 1 ? 'active' : 'inactive';
    if (!env.isDemoApiMode) {
      return await httpClient.patch(`/users/${id}/status`, { isActive: numeric, status });
    }

    const all = await getDemoUsers();
    const next = all.map((u) => (u.id === id ? normalizeDemoUser({ ...u, isActive: numeric, status }) : u));
    await asyncStorage.setJson(DEMO_USERS_STORAGE_KEY, next);
    return { success: true, message: `User status changed to ${status}` };
  },

  async getUserPermissions(id) {
    if (!env.isDemoApiMode) {
      const res = await httpClient.get(`/users/${id}/permissions`);
      return res?.data || res;
    }

    const all = await getDemoUsers();
    const user = all.find((u) => u.id === id);
    const enabledSet = new Set(user?.modules || ['daily_sales', 'pos_orders', 'cashier']);
    const modules = DEFAULT_MODULES.map((m) => ({
      ...m,
      isEnabled: enabledSet.has(m.moduleKey) ? 1 : 0,
    }));
    const grantedModules = modules.filter((m) => m.isEnabled === 1).length;
    return {
      modules,
      meta: { totalModules: modules.length, grantedModules },
    };
  },

  async updateUserPermissions(id, modules) {
    const moduleKeys = Array.isArray(modules)
      ? modules.map((m) => (typeof m === 'string' ? m : m.moduleKey))
      : [];
    if (!env.isDemoApiMode) {
      return await httpClient.put(`/users/${id}/permissions`, { modules: moduleKeys });
    }

    const all = await getDemoUsers();
    const next = all.map((u) => (u.id === id ? { ...u, modules: moduleKeys } : u));
    await asyncStorage.setJson(DEMO_USERS_STORAGE_KEY, next);
    return { success: true, message: 'User permissions updated successfully' };
  },

  async resetPassword(id, passwords) {
    if (!env.isDemoApiMode) {
      return await httpClient.post(`/users/${id}/reset-password`, passwords);
    }
    return { success: true, message: 'Password reset successfully' };
  },

  async sendResetLink(email) {
    if (!env.isDemoApiMode) {
      return await httpClient.post('/auth/forgot-password', { email });
    }
    return { success: true, message: `Password reset link sent to ${email}` };
  },

  async deleteUser(id) {
    if (!env.isDemoApiMode) {
      return await httpClient.delete(`/users/${id}`);
    }
    const all = await getDemoUsers();
    const next = all.filter((u) => u.id !== id);
    await asyncStorage.setJson(DEMO_USERS_STORAGE_KEY, next);
    return { success: true, message: 'User deleted successfully' };
  },

  async getRolesMeta() {
    if (!env.isDemoApiMode) {
      try {
        const res = await httpClient.get('/users/meta/roles');
        const list = res?.data?.roles || res?.roles || res?.data || [];
        if (Array.isArray(list) && list.length > 0) return list;
      } catch {
        // fallback to default roles
      }
    }
    return DEFAULT_ROLES;
  },

  async getStoresMeta() {
    if (!env.isDemoApiMode) {
      try {
        const res = await httpClient.get('/users/meta/stores');
        const list = res?.data?.stores || res?.stores || res?.data || [];
        if (Array.isArray(list)) return list;
      } catch {
        // fallback
      }
    }
    return INITIAL_STORES.map((s) => ({
      id: s.id,
      name: s.name,
      code: s.code,
      formattedCode: `#${s.code}`,
      displayName: `${s.name} (${s.code})`,
      isPrimary: s.isHeadquarters ? 1 : 0,
    }));
  },
};
