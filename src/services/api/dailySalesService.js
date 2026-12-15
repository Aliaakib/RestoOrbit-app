/**
 * Daily Sales domain service mirroring resto-orbit-frontend dailySalesApi.js.
 * Supports live API mode via httpClient and persistent local Demo mode via AsyncStorage.
 */
import { env } from '@/config/env';
import { INITIAL_CASHIERS, INITIAL_STORES, INITIAL_USERS } from '@/data/mockData';
import {
  buildShiftSlug,
  buildWhatsAppMessageFromShift,
  calculateDenominationTotal,
  calculateLaborPercent,
  calculateSafeBillsTotal,
  calculateSafeCoinsBreakdown,
  DEFAULT_OVERVIEW_DATA,
  evaluateLocalChangeReport,
  formatDateToYMD,
  formatTimeTaken,
  formatUsaDate,
  generateDefaultPendingRecords,
  getDayCount,
  getDayName,
  INITIAL_WEB_REGISTERS_DATA,
  normalizeRegistersData,
  normalizeSafeCountData,
  parseDateLocal,
  REGISTER_KEYS,
  SHIFT_TIMINGS,
} from '@/screens/dailySales/dailySalesUtils';
import { asyncStorage } from '@/services/storage/asyncStorage';
import { httpClient } from './httpClient';
import { storeService } from './storeService';

const DEMO_SHIFTS_STORAGE_KEY = 'restoorbit.daily_sales.demo_shifts_v1';

function buildSeededDemoShifts() {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  const todayYmd = formatDateToYMD(today);
  const yesterdayYmd = formatDateToYMD(yesterday);

  const shift1Registers = normalizeRegistersData(INITIAL_WEB_REGISTERS_DATA);
  shift1Registers['front-left'].cashier = 'Maya Patel';
  shift1Registers['front-right'].cashier = 'Lucas Bennett';
  shift1Registers['drive-thru'].cashier = 'Nadia Alvarez';

  const safe1 = normalizeSafeCountData({ priorShiftBaseline: 1000.0 });
  const safe2 = normalizeSafeCountData({ priorShiftBaseline: safe1.totalSafeCount });

  return {
    [buildShiftSlug('10101', todayYmd, 'Shift 1', 'STR-001')]: {
      id: buildShiftSlug('10101', todayYmd, 'Shift 1', 'STR-001'),
      shiftCode: buildShiftSlug('10101', todayYmd, 'Shift 1', 'STR-001'),
      date: todayYmd,
      rawDate: todayYmd,
      day: getDayName(today),
      storeId: 'STR-001',
      storeCode: '10101',
      storeName: 'Downtown Bistro (Main)',
      shift: 'Shift 1',
      shiftTime: SHIFT_TIMINGS['Shift 1'],
      shiftTiming: SHIFT_TIMINGS['Shift 1'],
      manager: 'Sarah Jenkins',
      status: 'Submitted',
      weather: '72°F · Partly Cloudy',
      event: 'Live Acoustic Patio Night',
      submittedAt: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 16, 12, 0).toISOString(),
      lastSyncBy: 'Sarah Jenkins',
      lastSyncAt: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 16, 12, 0).toISOString(),
      timeTakenSeconds: 432,
      timeTakenFormatted: formatTimeTaken(432),
      totalDurationSeconds: 432,
      registers: shift1Registers,
      safeCount: safe1,
      overview: {
        ...DEFAULT_OVERVIEW_DATA,
        netSales: 3842.5,
        laborCost: 890.0,
        laborPercent: calculateLaborPercent(890.0, 3842.5),
        peakMinutes: 2,
        peakSeconds: 18,
        shiftMinutes: 2,
        shiftSeconds: 34,
        perfectTimeSeconds: 92,
        pulledCars: 3,
        traineesCount: 2,
        notes: 'Smooth lunch rush; Drive Thru card terminal settled on time.',
      },
      shiftSale: 3842.5,
      cashOverShort: -3.93,
      totals: {
        totalCashOnHand: 944.25,
        totalCashOverShort: -3.93,
      },
    },
    [buildShiftSlug('20450', yesterdayYmd, 'Shift 2', 'STR-002')]: {
      id: buildShiftSlug('20450', yesterdayYmd, 'Shift 2', 'STR-002'),
      shiftCode: buildShiftSlug('20450', yesterdayYmd, 'Shift 2', 'STR-002'),
      date: yesterdayYmd,
      rawDate: yesterdayYmd,
      day: getDayName(yesterday),
      storeId: 'STR-002',
      storeCode: '20450',
      storeName: 'Uptown Express',
      shift: 'Shift 2',
      shiftTime: SHIFT_TIMINGS['Shift 2'],
      shiftTiming: SHIFT_TIMINGS['Shift 2'],
      manager: 'David Kim',
      status: 'Submitted',
      weather: '66°F · Clear Evening',
      event: 'Neighborhood Food Festival',
      submittedAt: new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 23, 45, 0).toISOString(),
      lastSyncBy: 'David Kim',
      lastSyncAt: new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 23, 45, 0).toISOString(),
      timeTakenSeconds: 518,
      timeTakenFormatted: formatTimeTaken(518),
      totalDurationSeconds: 518,
      registers: shift1Registers,
      safeCount: safe2,
      overview: {
        ...DEFAULT_OVERVIEW_DATA,
        netSales: 2915.75,
        laborCost: 710.0,
        laborPercent: calculateLaborPercent(710.0, 2915.75),
        lastHourSales: 342.5,
        thisYearSales: 2915.75,
        lastYearSales: 2640.0,
        peakMinutes: 2,
        peakSeconds: 45,
        shiftMinutes: 2,
        shiftSeconds: 52,
        perfectTimeSeconds: 88,
        pulledCars: 5,
        traineesCount: 1,
        notes: 'One voided cash order verified by shift supervisor.',
      },
      shiftSale: 2915.75,
      cashOverShort: -2.5,
      totals: {
        totalCashOnHand: 944.25,
        totalCashOverShort: -2.5,
      },
    },
    [buildShiftSlug('30812', yesterdayYmd, 'Shift 1', 'STR-003')]: {
      id: buildShiftSlug('30812', yesterdayYmd, 'Shift 1', 'STR-003'),
      shiftCode: buildShiftSlug('30812', yesterdayYmd, 'Shift 1', 'STR-003'),
      date: yesterdayYmd,
      rawDate: yesterdayYmd,
      day: getDayName(yesterday),
      storeId: 'STR-003',
      storeCode: '30812',
      storeName: 'Westside Rooftop & Lounge',
      shift: 'Shift 1',
      shiftTime: SHIFT_TIMINGS['Shift 1'],
      shiftTiming: SHIFT_TIMINGS['Shift 1'],
      manager: 'Elena Rodriguez',
      status: 'In Progress',
      weather: '70°F · Breezy',
      event: 'Patio Brunch Service',
      submittedAt: null,
      lastSyncBy: 'Elena Rodriguez',
      lastSyncAt: new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 15, 20, 0).toISOString(),
      totalDurationSeconds: 185,
      registers: shift1Registers,
      safeCount: safe1,
      overview: {
        ...DEFAULT_OVERVIEW_DATA,
        netSales: 1640.0,
        laborCost: 420.0,
        laborPercent: calculateLaborPercent(420.0, 1640.0),
        notes: 'Awaiting patio bar drawer verification.',
      },
      shiftSale: 1640.0,
      cashOverShort: 0.0,
      totals: {
        totalCashOnHand: 948.18,
        totalCashOverShort: 0.0,
      },
    },
  };
}

let memoryDemoStore = null;

async function getDemoStoreMap() {
  if (memoryDemoStore) return memoryDemoStore;
  try {
    const saved = await asyncStorage.getItem(DEMO_SHIFTS_STORAGE_KEY);
    if (saved && typeof saved === 'object') {
      memoryDemoStore = { ...buildSeededDemoShifts(), ...saved };
      return memoryDemoStore;
    }
  } catch {
    // ignore storage read errors
  }
  memoryDemoStore = buildSeededDemoShifts();
  return memoryDemoStore;
}

async function persistDemoStoreMap(nextMap) {
  memoryDemoStore = nextMap;
  try {
    await asyncStorage.setItem(DEMO_SHIFTS_STORAGE_KEY, nextMap);
  } catch {
    // ignore storage write errors
  }
}

function computeTotalsFromPayload(payload) {
  const registers = normalizeRegistersData(payload.registers);
  let totalCashOnHand = 0;
  let totalCashPerRegister = 0;

  REGISTER_KEYS.forEach((key) => {
    const reg = registers[key];
    const cashOnHand =
      calculateDenominationTotal(reg.bills) + calculateDenominationTotal(reg.coins);
    totalCashOnHand += cashOnHand;
    totalCashPerRegister += Number(reg.cashPerRegister || 0);
  });

  const totalCashOverShort = Number((totalCashOnHand - totalCashPerRegister).toFixed(2));
  const safeCount = normalizeSafeCountData(payload.safeCount);
  const billsTotal = calculateSafeBillsTotal(safeCount.bills);
  const coinBreakdown = calculateSafeCoinsBreakdown(safeCount.coins);
  const totalSafeCount = Number((billsTotal + coinBreakdown.totalCoins).toFixed(2));
  safeCount.totalSafeCount = totalSafeCount;
  safeCount.variance = Number((totalSafeCount - safeCount.priorShiftBaseline).toFixed(2));

  const netSales = Number(payload.overview?.netSales ?? 0);
  const laborCost = Number(payload.overview?.laborCost ?? 0);
  const laborPercent = calculateLaborPercent(laborCost, netSales);

  return {
    registers,
    safeCount,
    overview: {
      ...DEFAULT_OVERVIEW_DATA,
      ...payload.overview,
      netSales,
      laborCost,
      laborPercent,
    },
    totals: {
      totalCashOnHand: Number(totalCashOnHand.toFixed(2)),
      totalCashOverShort,
    },
    shiftSale: netSales,
    cashOverShort: totalCashOverShort,
  };
}

function parseSlugMeta(shiftId) {
  const str = String(shiftId || '');
  const codeMatch = str.match(/^([^-]+)-(\d{4}-\d{2}-\d{2})-shift-(1|2)$/i);
  if (codeMatch) {
    const store =
      INITIAL_STORES.find((s) => String(s.code) === String(codeMatch[1])) || INITIAL_STORES[0];
    const shift = codeMatch[3] === '2' ? 'Shift 2' : 'Shift 1';
    return {
      store,
      rawDate: codeMatch[2],
      shift,
    };
  }
  const slotMatch = str.match(/^slot_(.+?)_(\d{4}-\d{2}-\d{2})_Shift_(1|2)$/i);
  if (slotMatch) {
    const store =
      INITIAL_STORES.find((s) => String(s.id) === String(slotMatch[1])) || INITIAL_STORES[0];
    const shift = slotMatch[3] === '2' ? 'Shift 2' : 'Shift 1';
    return {
      store,
      rawDate: slotMatch[2],
      shift,
    };
  }
  return null;
}

export const dailySalesService = {
  async getStores() {
    if (env.isDemoApiMode) {
      const res = await storeService.getStores({ limit: 100 }).catch(() => ({ stores: INITIAL_STORES }));
      return Array.isArray(res?.stores) ? res.stores : INITIAL_STORES;
    }
    const res = await httpClient.get('/stores?limit=100');
    return res?.data?.stores || res?.data || res || [];
  },

  async getDashboard({ store = 'all', shift = 'All', startDate, endDate }) {
    const startYmd = formatDateToYMD(startDate || new Date());
    const endYmd = formatDateToYMD(endDate || startYmd);
    const isSingleDate = startYmd === endYmd;

    if (!env.isDemoApiMode) {
      const qs = new URLSearchParams({
        store,
        shift,
        startDate: startYmd,
        endDate: endYmd,
      }).toString();
      const res = await httpClient.get(`/daily-sales?${qs}`);
      return res?.data || res;
    }

    const demoMap = await getDemoStoreMap();
    const targetStores =
      store && store !== 'all'
        ? INITIAL_STORES.filter((s) => String(s.id) === String(store))
        : INITIAL_STORES.slice(0, 3);

    const storesToRender = targetStores.length > 0 ? targetStores : [INITIAL_STORES[0]];

    const startObj = parseDateLocal(startYmd);
    const endObj = parseDateLocal(endYmd);
    const dates = [];
    const cursor = new Date(startObj);
    let guard = 0;
    while (cursor <= endObj && guard < 31) {
      dates.push(formatDateToYMD(cursor));
      cursor.setDate(cursor.getDate() + 1);
      guard += 1;
    }
    dates.reverse();

    const shiftTypes = shift === 'All' ? ['Shift 1', 'Shift 2'] : [shift];
    const records = [];

    dates.forEach((ymd) => {
      storesToRender.forEach((st) => {
        shiftTypes.forEach((stType) => {
          const slug = buildShiftSlug(st.code, ymd, stType, st.id);
          const existing =
            demoMap[slug] ||
            Object.values(demoMap).find(
              (item) =>
                String(item.storeId) === String(st.id) &&
                String(item.rawDate || item.date) === ymd &&
                item.shift === stType
            );

          if (existing) {
            records.push({
              ...existing,
              id: existing.shiftCode || existing.id || slug,
              shiftCode: existing.shiftCode || slug,
              date: formatUsaDate(existing.rawDate || existing.date),
              rawDate: existing.rawDate || ymd,
              day: existing.day || getDayName(ymd),
              shiftTiming: existing.shiftTiming || existing.shiftTime || SHIFT_TIMINGS[stType],
              safeCount:
                typeof existing.safeCount === 'object'
                  ? Number(existing.safeCount.totalSafeCount || 0)
                  : Number(existing.safeCount || 0),
            });
          } else if (store !== 'all' || st.id === 'STR-001') {
            const generated = generateDefaultPendingRecords(
              { store: st.id, shift: stType, startDate: ymd, endDate: ymd },
              st
            );
            records.push(...generated);
          }
        });
      });
    });

    const submitted = records.filter((r) => r.status === 'Submitted');
    const netSales = submitted.reduce((sum, r) => sum + Number(r.shiftSale || 0), 0);
    const cashOverShort = submitted.reduce((sum, r) => sum + Number(r.cashOverShort || 0), 0);
    const latestWithSafe =
      submitted[0] || records.find((r) => Number(r.safeCount) > 0) || records[0];
    const safeCount = latestWithSafe ? Number(latestWithSafe.safeCount || 0) : 0;

    let dailyContext = {
      isSingleDate,
      weather: '-',
      event: '-',
    };

    if (isSingleDate) {
      const savedWithContext = records.find(
        (r) =>
          r.status !== 'Pending' &&
          ((r.weather && r.weather !== '-') || (r.event && r.event !== '-'))
      );
      if (savedWithContext) {
        dailyContext = {
          isSingleDate: true,
          weather: savedWithContext.weather || '-',
          event: savedWithContext.event || '-',
        };
      }
    }

    return {
      records,
      kpis: {
        netSales: Number(netSales.toFixed(2)),
        cashOverShort: Number(cashOverShort.toFixed(2)),
        safeCount: Number(safeCount.toFixed(2)),
        shiftProgress: `${submitted.length} of ${records.length}`,
        totalShifts: records.length,
        submittedShifts: submitted.length,
      },
      dailyContext,
      submittedSalesTotal: Number(netSales.toFixed(2)),
      filtersApplied: {
        store,
        shift,
        startDate: startYmd,
        endDate: endYmd,
        isSingleDate,
        dayCount: getDayCount(startYmd, endYmd),
      },
    };
  },

  async getShiftById(shiftId) {
    if (!shiftId) throw new Error('Shift ID is required.');
    if (!env.isDemoApiMode) {
      const res = await httpClient.get(`/daily-sales/${encodeURIComponent(shiftId)}`);
      return res?.data || res;
    }

    const demoMap = await getDemoStoreMap();
    const storesRes = await storeService.getStores({ limit: 100 }).catch(() => ({ stores: INITIAL_STORES }));
    const storeList = Array.isArray(storesRes?.stores) ? storesRes.stores : INITIAL_STORES;

    if (demoMap[shiftId]) {
      const existingShift = demoMap[shiftId];
      const matchedStore = storeList.find((s) => String(s.id) === String(existingShift.storeId));
      return {
        ...existingShift,
        requireCashier:
          matchedStore?.requireCashier !== undefined && matchedStore?.requireCashier !== null
            ? Boolean(matchedStore.requireCashier)
            : true,
      };
    }

    const meta = parseSlugMeta(shiftId);
    const baseStore = meta?.store || INITIAL_STORES[0];
    const store = storeList.find((s) => String(s.id) === String(baseStore.id)) || baseStore;
    const rawDate = meta?.rawDate || formatDateToYMD(new Date());
    const shift = meta?.shift || 'Shift 1';

    return {
      id: shiftId,
      shiftCode: shiftId,
      storeId: store.id,
      storeCode: store.code,
      storeName: store.name,
      requireCashier:
        store.requireCashier !== undefined && store.requireCashier !== null
          ? Boolean(store.requireCashier)
          : true,
      shift,
      date: rawDate,
      rawDate,
      day: getDayName(rawDate),
      shiftTime: SHIFT_TIMINGS[shift],
      manager: '',
      weather: '',
      event: '',
      status: 'Pending',
      lastSyncBy: null,
      lastSyncAt: null,
      submittedAt: null,
      totalDurationSeconds: 0,
      timeTakenSeconds: null,
      timeTakenFormatted: null,
      safeCount: normalizeSafeCountData({ priorShiftBaseline: 1000.0 }),
      registers: normalizeRegistersData(INITIAL_WEB_REGISTERS_DATA),
      overview: { ...DEFAULT_OVERVIEW_DATA },
    };
  },

  async startTiming(payload) {
    if (!env.isDemoApiMode) {
      const res = await httpClient.post('/daily-sales/start-timing', {
        id: payload.id || payload.shiftCode,
        storeId: payload.storeId,
        storeName: payload.storeName,
        shift: payload.shift,
        date: formatDateToYMD(payload.rawDate || payload.date || new Date()),
        shiftTime: payload.shiftTime || payload.shiftTiming,
        manager: payload.manager && payload.manager !== '-' ? payload.manager : null,
      });
      return res?.data || res;
    }
    return {
      id: payload.id || payload.shiftCode,
      status: 'In Progress',
      timingStatus: 'in_progress',
      totalDurationSeconds: 0,
    };
  },

  async resumeTiming(shiftId) {
    if (!shiftId) return null;
    if (!env.isDemoApiMode) {
      const res = await httpClient.post('/daily-sales/resume-timing', { id: shiftId });
      return res?.data || res;
    }
    return {
      id: shiftId,
      status: 'In Progress',
      timingStatus: 'in_progress',
    };
  },

  async saveDraft(payload) {
    if (!env.isDemoApiMode) {
      const res = await httpClient.post('/daily-sales/draft', payload);
      return res?.data || res;
    }

    const demoMap = await getDemoStoreMap();
    const computed = computeTotalsFromPayload(payload);
    const nowIso = new Date().toISOString();
    const key = payload.shiftCode || payload.id;

    const record = {
      ...demoMap[key],
      ...payload,
      ...computed,
      id: key,
      shiftCode: key,
      rawDate: formatDateToYMD(payload.date),
      day: getDayName(payload.date),
      shiftTiming: payload.shiftTime || SHIFT_TIMINGS[payload.shift],
      status: 'In Progress',
      lastSyncBy: payload.manager || 'Shift Manager',
      lastSyncAt: nowIso,
      total_duration_seconds: payload.totalDurationSeconds || 0,
    };

    await persistDemoStoreMap({ ...demoMap, [key]: record });
    return record;
  },

  async submitShift(payload) {
    if (!env.isDemoApiMode) {
      const res = await httpClient.post('/daily-sales/submit', payload);
      return res?.data || res;
    }

    const storesRes = await storeService.getStores({ limit: 100 }).catch(() => ({ stores: INITIAL_STORES }));
    const storeList = Array.isArray(storesRes?.stores) ? storesRes.stores : INITIAL_STORES;
    const matchedStore = storeList.find((s) => String(s.id) === String(payload.storeId));
    const requireCashier =
      matchedStore?.requireCashier !== undefined && matchedStore?.requireCashier !== null
        ? Boolean(matchedStore.requireCashier)
        : true;
    if (requireCashier) {
      const missing = REGISTER_KEYS.filter((k) => !String(payload.registers?.[k]?.cashier || '').trim());
      if (missing.length > 0) {
        throw new Error(`Cashier name is required for all registers (${missing.join(', ')}).`);
      }
    }

    const demoMap = await getDemoStoreMap();
    const computed = computeTotalsFromPayload(payload);
    const nowIso = new Date().toISOString();
    const key = payload.shiftCode || payload.id;
    const totalSecs = Number(payload.timeTakenSeconds ?? payload.totalDurationSeconds ?? 0);

    const record = {
      ...demoMap[key],
      ...payload,
      ...computed,
      id: key,
      shiftCode: key,
      rawDate: formatDateToYMD(payload.date),
      day: getDayName(payload.date),
      shiftTiming: payload.shiftTime || SHIFT_TIMINGS[payload.shift],
      status: 'Submitted',
      submittedAt: nowIso,
      lastSyncBy: payload.manager || 'Shift Manager',
      lastSyncAt: nowIso,
      timeTakenSeconds: totalSecs,
      time_taken_seconds: totalSecs,
      timeTakenFormatted: formatTimeTaken(totalSecs),
    };

    await persistDemoStoreMap({ ...demoMap, [key]: record });
    return record;
  },

  async updateSubmittedShift(shiftId, payload) {
    if (!env.isDemoApiMode) {
      const res = await httpClient.put(`/daily-sales/${encodeURIComponent(shiftId)}`, payload);
      return res?.data || res;
    }

    const storesRes = await storeService.getStores({ limit: 100 }).catch(() => ({ stores: INITIAL_STORES }));
    const storeList = Array.isArray(storesRes?.stores) ? storesRes.stores : INITIAL_STORES;
    const matchedStore = storeList.find((s) => String(s.id) === String(payload.storeId));
    const requireCashier =
      matchedStore?.requireCashier !== undefined && matchedStore?.requireCashier !== null
        ? Boolean(matchedStore.requireCashier)
        : true;
    if (requireCashier) {
      const missing = REGISTER_KEYS.filter((k) => !String(payload.registers?.[k]?.cashier || '').trim());
      if (missing.length > 0) {
        throw new Error(`Cashier name is required for all registers (${missing.join(', ')}).`);
      }
    }

    const demoMap = await getDemoStoreMap();
    const computed = computeTotalsFromPayload(payload);
    const nowIso = new Date().toISOString();
    const key = payload.shiftCode || shiftId;

    const existing = demoMap[key] || {};
    const record = {
      ...existing,
      ...payload,
      ...computed,
      id: key,
      shiftCode: key,
      rawDate: formatDateToYMD(payload.date),
      day: getDayName(payload.date),
      shiftTiming: payload.shiftTime || SHIFT_TIMINGS[payload.shift],
      status: 'Submitted',
      submittedAt: existing.submittedAt || nowIso,
      lastSyncBy: payload.manager || 'Admin',
      lastSyncAt: nowIso,
    };

    await persistDemoStoreMap({ ...demoMap, [key]: record });
    return record;
  },

  async getWhatsAppReport(shiftId) {
    if (!env.isDemoApiMode) {
      const res = await httpClient.get(`/daily-sales/${encodeURIComponent(shiftId)}/whatsapp`);
      return res?.data || res;
    }

    const demoMap = await getDemoStoreMap();
    const shift = await this.getShiftById(shiftId);
    const isShift2 = shift.shift === 'Shift 2';
    const baseDate = parseDateLocal(shift.rawDate || shift.date);
    if (!isShift2) baseDate.setDate(baseDate.getDate() - 1);
    const priorYmd = formatDateToYMD(baseDate);
    const priorShiftType = isShift2 ? 'Shift 1' : 'Shift 2';
    const priorSlug = buildShiftSlug(shift.storeCode, priorYmd, priorShiftType, shift.storeId);
    const priorShift = demoMap[priorSlug] || null;

    const messageText = buildWhatsAppMessageFromShift(shift, priorShift);
    return {
      shift,
      messageText,
      encodedUrl: `https://api.whatsapp.com/send?text=${encodeURIComponent(messageText)}`,
    };
  },

  async getActiveManagers() {
    if (!env.isDemoApiMode) {
      try {
        const res = await httpClient.get('/daily-sales/meta/managers');
        return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      } catch (err) {
        if (err?.status === 404) {
          try {
            const fallback = await httpClient.get('/users?limit=100&status=active');
            const users = fallback?.data?.users || fallback?.users || [];
            return users.filter((u) => String(u.role || '').toLowerCase().includes('manager'));
          } catch {
            return [];
          }
        }
        return [];
      }
    }
    return INITIAL_USERS.filter((u) => u.status === 'Active' && u.role.toLowerCase().includes('manager'));
  },

  async getActiveCashiers() {
    if (!env.isDemoApiMode) {
      try {
        const res = await httpClient.get('/daily-sales/meta/cashiers');
        return Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      } catch (err) {
        if (err?.status === 404) {
          try {
            const fallback = await httpClient.get('/cashiers?limit=100&status=active');
            return fallback?.data?.cashiers || fallback?.cashiers || [];
          } catch {
            return [];
          }
        }
        return [];
      }
    }
    return INITIAL_CASHIERS.filter((c) => c.status === 'Active');
  },

  async getStoreChangeConfig(storeId) {
    if (!env.isDemoApiMode && storeId) {
      try {
        const res = await httpClient.get(`/stores/${storeId}/change-config`);
        return res?.data || res || null;
      } catch {
        return null;
      }
    }
    return null;
  },

  async evaluateChangeReport({ storeId, bills = [], coins = [] }) {
    if (!env.isDemoApiMode && storeId) {
      try {
        const res = await httpClient.post('/daily-sales/change-report', { storeId, bills, coins });
        if (res?.data || res) return res?.data || res;
      } catch {
        // fall through to local evaluation
      }
    }
    return evaluateLocalChangeReport({ safeCountData: { bills, coins } });
  },
};
