/**
 * Daily Sales domain helpers, defaults, calculations, and formatters.
 * Mirrors resto-orbit-frontend/src/core/daily-sales data & calculation logic.
 */
import { INITIAL_STORES } from '@/data/mockData';

export const SHIFT_OPTIONS = ['All', 'Shift 1', 'Shift 2'];

export const SHIFT_TIMINGS = Object.freeze({
  'Shift 1': '8:00 AM – 4:00 PM',
  'Shift 2': '4:00 PM – 12:00 AM',
});

export const REGISTER_KEYS = ['front-left', 'front-right', 'drive-thru'];

export const REGISTER_LABELS = Object.freeze({
  'front-left': 'FRONT LEFT',
  'front-right': 'FRONT RIGHT',
  'drive-thru': 'DRIVE THRU',
});

export const DEFAULT_BILLS = [
  { id: 'b-1', denom: 1.0, label: '$1.00', qty: 3 },
  { id: 'b-2', denom: 5.0, label: '$5.00', qty: 2 },
  { id: 'b-3', denom: 10.0, label: '$10.00', qty: 0 },
  { id: 'b-4', denom: 20.0, label: '$20.00', qty: 2 },
  { id: 'b-5', denom: 50.0, label: '$50.00', qty: 2 },
  { id: 'b-6', denom: 100.0, label: '$100.00', qty: 0 },
  { id: 'b-7', denom: 2.0, label: '$2.00', qty: 0 },
];

export const DEFAULT_COINS = [
  { id: 'c-1', denom: 0.25, label: '$0.25 - Quarter', qty: 3 },
  { id: 'c-2', denom: 0.1, label: '$0.10 - Dime', qty: 0 },
  { id: 'c-3', denom: 0.05, label: '$0.05 - Nickel', qty: 0 },
  { id: 'c-4', denom: 0.01, label: '$0.01 - Penny', qty: 3 },
  { id: 'c-5', denom: 1.0, label: '$1.00 - Dollar coin', qty: 0 },
  { id: 'c-6', denom: 0.5, label: '$0.50 - Half dollar', qty: 0 },
];

export const INITIAL_WEB_REGISTERS_DATA = {
  'front-left': {
    id: 'front-left',
    name: 'Front Left',
    code: 'POS-01',
    cashier: '',
    bills: DEFAULT_BILLS.map((b) => ({ ...b })),
    coins: DEFAULT_COINS.map((c) => ({ ...c })),
    cashPerRegister: 153.76,
    externalCreditCard: 120.0,
    refund: 5.0,
  },
  'front-right': {
    id: 'front-right',
    name: 'Front Right',
    code: 'POS-02',
    cashier: '',
    bills: [
      { id: 'b-1', denom: 1.0, label: '$1.00', qty: 10 },
      { id: 'b-2', denom: 5.0, label: '$5.00', qty: 20 },
      { id: 'b-3', denom: 10.0, label: '$10.00', qty: 10 },
      { id: 'b-4', denom: 20.0, label: '$20.00', qty: 10 },
      { id: 'b-5', denom: 50.0, label: '$50.00', qty: 0 },
      { id: 'b-6', denom: 100.0, label: '$100.00', qty: 0 },
      { id: 'b-7', denom: 2.0, label: '$2.00', qty: 0 },
    ],
    coins: [
      { id: 'c-1', denom: 0.25, label: '$0.25 - Quarter', qty: 0 },
      { id: 'c-2', denom: 0.1, label: '$0.10 - Dime', qty: 2 },
      { id: 'c-3', denom: 0.05, label: '$0.05 - Nickel', qty: 0 },
      { id: 'c-4', denom: 0.01, label: '$0.01 - Penny', qty: 2 },
      { id: 'c-5', denom: 1.0, label: '$1.00 - Dollar coin', qty: 0 },
      { id: 'c-6', denom: 0.5, label: '$0.50 - Half dollar', qty: 0 },
    ],
    cashPerRegister: 410.22,
    externalCreditCard: 150.0,
    refund: 0.0,
  },
  'drive-thru': {
    id: 'drive-thru',
    name: 'Drive Thru',
    code: 'POS-03',
    cashier: '',
    bills: [
      { id: 'b-1', denom: 1.0, label: '$1.00', qty: 20 },
      { id: 'b-2', denom: 5.0, label: '$5.00', qty: 20 },
      { id: 'b-3', denom: 10.0, label: '$10.00', qty: 10 },
      { id: 'b-4', denom: 20.0, label: '$20.00', qty: 8 },
      { id: 'b-5', denom: 50.0, label: '$50.00', qty: 0 },
      { id: 'b-6', denom: 100.0, label: '$100.00', qty: 0 },
      { id: 'b-7', denom: 2.0, label: '$2.00', qty: 0 },
    ],
    coins: [
      { id: 'c-1', denom: 0.25, label: '$0.25 - Quarter', qty: 1 },
      { id: 'c-2', denom: 0.1, label: '$0.10 - Dime', qty: 0 },
      { id: 'c-3', denom: 0.05, label: '$0.05 - Nickel', qty: 0 },
      { id: 'c-4', denom: 0.01, label: '$0.01 - Penny', qty: 0 },
      { id: 'c-5', denom: 1.0, label: '$1.00 - Dollar coin', qty: 0 },
      { id: 'c-6', denom: 0.5, label: '$0.50 - Half dollar', qty: 0 },
    ],
    cashPerRegister: 384.2,
    externalCreditCard: 280.0,
    refund: 7.5,
  },
};

export const DEFAULT_SAFE_BILLS = [
  { id: 'sb-1', denom: 1.0, label: '$1.00', qty: '' },
  { id: 'sb-2', denom: 5.0, label: '$5.00', qty: '' },
  { id: 'sb-3', denom: 10.0, label: '$10.00', qty: '' },
  { id: 'sb-4', denom: 20.0, label: '$20.00', qty: '' },
  { id: 'sb-5', denom: 50.0, label: '$50.00', qty: '' },
  { id: 'sb-6', denom: 100.0, label: '$100.00', qty: '' },
  { id: 'sb-7', denom: 2.0, label: '$2.00', qty: '' },
];

export const DEFAULT_SAFE_COINS = [
  {
    id: 'sc-1',
    name: 'Quarters · $0.25',
    rollDesc: '$10.00 / whole roll',
    denom: 0.25,
    rollValue: 10.0,
    hasRolls: true,
    looseQty: '',
    expected: 5,
    rollsQty: '',
  },
  {
    id: 'sc-2',
    name: 'Dimes · $0.10',
    rollDesc: '$5.00 / whole roll',
    denom: 0.1,
    rollValue: 5.0,
    hasRolls: true,
    looseQty: '',
    expected: 5,
    rollsQty: '',
  },
  {
    id: 'sc-3',
    name: 'Nickels · $0.05',
    rollDesc: '$2.00 / whole roll',
    denom: 0.05,
    rollValue: 2.0,
    hasRolls: true,
    looseQty: '',
    expected: 3,
    rollsQty: '',
  },
  {
    id: 'sc-4',
    name: 'Pennies · $0.01',
    rollDesc: '$0.50 / whole roll',
    denom: 0.01,
    rollValue: 0.5,
    hasRolls: true,
    looseQty: '',
    expected: 3,
    rollsQty: '',
  },
  {
    id: 'sc-5',
    name: 'Dollar coins · $1.00',
    rollDesc: 'Loose coins only',
    denom: 1.0,
    rollValue: null,
    hasRolls: false,
    looseQty: '',
    expected: null,
    rollsQty: '',
  },
  {
    id: 'sc-6',
    name: 'Half dollars · $0.50',
    rollDesc: 'Loose coins only',
    denom: 0.5,
    rollValue: null,
    hasRolls: false,
    looseQty: '',
    expected: null,
    rollsQty: '',
  },
];

export const DEFAULT_SAFE_COUNT_DATA = {
  priorShiftBaseline: 1000.0,
  bills: DEFAULT_SAFE_BILLS,
  coins: DEFAULT_SAFE_COINS,
};

export const DEFAULT_OVERVIEW_DATA = {
  netSales: 2282.88,
  laborCost: 660.18,
  lastHourSales: 0,
  frontTimerMinutes: 15,
  frontTimerSeconds: 0,
  shiftMinutes: 145,
  shiftSeconds: 0,
  pulledCars: 4,
  carsOver430: 0,
  carsOver430Total: 0,
  traineesCount: 3,
  thisYearSales: 1878.78,
  lastYearSales: 1548.22,
  notes: '',
};

export const DEFAULT_COIN_CONFIG = [
  {
    id: 'quarter',
    category: 'coin',
    name: 'Quarters · $0.25',
    rollValue: 10.0,
    rollLabel: '$10.00 / roll (40 coins)',
    totalChange: 0,
    minimumLimit: 0,
  },
  {
    id: 'dime',
    category: 'coin',
    name: 'Dimes · $0.10',
    rollValue: 5.0,
    rollLabel: '$5.00 / roll (50 coins)',
    totalChange: 0,
    minimumLimit: 0,
  },
  {
    id: 'nickel',
    category: 'coin',
    name: 'Nickels · $0.05',
    rollValue: 2.0,
    rollLabel: '$2.00 / roll (40 coins)',
    totalChange: 0,
    minimumLimit: 0,
  },
  {
    id: 'penny',
    category: 'coin',
    name: 'Pennies · $0.01',
    rollValue: 0.5,
    rollLabel: '$0.50 / roll (50 coins)',
    totalChange: 0,
    minimumLimit: 0,
  },
  {
    id: 'dollar-coin',
    category: 'coin',
    name: 'Dollar coins · $1.00',
    rollValue: 1.0,
    rollLabel: 'Loose coins only',
    totalChange: 0,
    minimumLimit: 0,
  },
  {
    id: 'half-dollar',
    category: 'coin',
    name: 'Half dollars · $0.50',
    rollValue: 0.5,
    rollLabel: 'Loose coins only',
    totalChange: 0,
    minimumLimit: 0,
  },
  {
    id: 'note-1',
    category: 'note',
    name: '$1.00',
    rollValue: 1.0,
    rollLabel: '$1.00 / note',
    totalChange: 0,
    minimumLimit: 0,
  },
  {
    id: 'note-2',
    category: 'note',
    name: '$2.00',
    rollValue: 2.0,
    rollLabel: '$2.00 / note',
    totalChange: 0,
    minimumLimit: 0,
  },
  {
    id: 'note-5',
    category: 'note',
    name: '$5.00',
    rollValue: 5.0,
    rollLabel: '$5.00 / note',
    totalChange: 0,
    minimumLimit: 0,
  },
  {
    id: 'note-10',
    category: 'note',
    name: '$10.00',
    rollValue: 10.0,
    rollLabel: '$10.00 / note',
    totalChange: 0,
    minimumLimit: 0,
  },
  {
    id: 'note-20',
    category: 'note',
    name: '$20.00',
    rollValue: 20.0,
    rollLabel: '$20.00 / note',
    totalChange: 0,
    minimumLimit: 0,
  },
  {
    id: 'note-50',
    category: 'note',
    name: '$50.00',
    rollValue: 50.0,
    rollLabel: '$50.00 / note',
    totalChange: 0,
    minimumLimit: 0,
  },
  {
    id: 'note-100',
    category: 'note',
    name: '$100.00',
    rollValue: 100.0,
    rollLabel: '$100.00 / note',
    totalChange: 0,
    minimumLimit: 0,
  },
];

export function parseDateLocal(value) {
  if (!value) return new Date();
  if (value instanceof Date) return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  if (typeof value === 'string') {
    const iso = value.trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (iso) {
      return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    }
    const usa = value.trim().match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (usa) {
      return new Date(Number(usa[3]), Number(usa[1]) - 1, Number(usa[2]));
    }
  }
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }
  return new Date();
}

export function formatDateToYMD(d) {
  if (!d) return '';
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.trim())) return d.trim();
  const dateObj = parseDateLocal(d);
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatUsaDate(value, separator = '-') {
  if (!value) return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (isoMatch) {
      return `${isoMatch[2].padStart(2, '0')}${separator}${isoMatch[3].padStart(2, '0')}${separator}${isoMatch[1]}`;
    }
    const slashMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (slashMatch) {
      const p1 = Number(slashMatch[1]);
      const p2 = Number(slashMatch[2]);
      if (p1 > 12 && p2 <= 12) {
        return `${String(p2).padStart(2, '0')}${separator}${String(p1).padStart(2, '0')}${separator}${slashMatch[3]}`;
      }
      return `${String(p1).padStart(2, '0')}${separator}${String(p2).padStart(2, '0')}${separator}${slashMatch[3]}`;
    }
  }
  const d = parseDateLocal(value);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const y = String(d.getFullYear());
  return `${m}${separator}${day}${separator}${y}`;
}

export function formatUsaDateTime(value) {
  if (!value) return '';
  try {
    const d = value instanceof Date ? value : new Date(value);
    if (!Number.isNaN(d.getTime())) {
      const usaDate = formatUsaDate(d);
      const timeStr = d.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
      return `${usaDate}, ${timeStr}`;
    }
  } catch {
    // ignore parse failure
  }
  return String(value || '');
}

export function getDayName(d) {
  const dateObj = parseDateLocal(d);
  return dateObj.toLocaleDateString('en-US', { weekday: 'long' });
}

export function getDayCount(startDate, endDate) {
  const s = parseDateLocal(startDate);
  const e = parseDateLocal(endDate || startDate);
  const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, diff);
}

export function formatTimeTaken(seconds) {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds))) return '-';
  const total = Math.max(0, Math.round(Number(seconds)));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function checkIsAdminUser(user) {
  if (!user) return true;
  const role = String(user.role || '').toLowerCase();
  return role.includes('admin') || role.includes('owner');
}

export function resolveAssignedStores(user) {
  if (Array.isArray(user?.assignedStores) && user.assignedStores.length > 0) {
    return user.assignedStores
      .map((s) => ({
        id: s.id || s.storeId,
        name: s.name || s.storeName || 'Store',
        code: s.code || s.storeCode || '',
      }))
      .filter((s) => s.id);
  }
  if (Array.isArray(user?.assignedStoreIds) && user.assignedStoreIds.length > 0) {
    return user.assignedStoreIds
      .map((id) => INITIAL_STORES.find((s) => String(s.id) === String(id)))
      .filter(Boolean)
      .map((s) => ({ id: s.id, name: s.name, code: s.code }));
  }
  return [resolveAssignedStore(user)];
}

export function resolveAssignedStore(user) {
  const defaultStore = INITIAL_STORES[0];
  if (!user) return { id: defaultStore.id, name: defaultStore.name, code: defaultStore.code };
  const storeName = user.storeName || defaultStore.name;
  const matched =
    INITIAL_STORES.find(
      (s) =>
        (user.storeId && String(s.id) === String(user.storeId)) ||
        s.name.toLowerCase() === String(storeName).toLowerCase()
    ) || defaultStore;
  return { id: matched.id, name: matched.name, code: matched.code };
}

export function buildShiftSlug(storeCode, dateStr, shiftType, fallbackStoreId = null) {
  const shiftNum = String(shiftType || '').trim() === 'Shift 2' ? '2' : '1';
  const cleanCode = storeCode ? String(storeCode).trim() : '';
  if (cleanCode && dateStr) {
    return `${cleanCode}-${dateStr}-shift-${shiftNum}`;
  }
  if (fallbackStoreId && dateStr) {
    return `slot_${fallbackStoreId}_${dateStr}_Shift_${shiftNum}`;
  }
  return '';
}

export function calculateDenominationTotal(items = []) {
  return Number(
    items
      .reduce((acc, item) => acc + (Number(item.denom) || 0) * (Number(item.qty) || 0), 0)
      .toFixed(2)
  );
}

export function calculateSafeBillsTotal(bills = []) {
  return calculateDenominationTotal(bills);
}

export function calculateSafeCoinsBreakdown(coins = []) {
  let looseTotal = 0;
  let rollsTotal = 0;

  coins.forEach((item) => {
    const looseAmount = (Number(item.denom) || 0) * (Number(item.looseQty) || 0);
    const rollsAmount = item.hasRolls
      ? (Number(item.rollValue) || 0) * (Number(item.rollsQty) || 0)
      : 0;
    looseTotal += looseAmount;
    rollsTotal += rollsAmount;
  });

  return {
    looseTotal: Number(looseTotal.toFixed(2)),
    rollsTotal: Number(rollsTotal.toFixed(2)),
    totalCoins: Number((looseTotal + rollsTotal).toFixed(2)),
  };
}

export function calculateLaborPercent(laborCost, netSales) {
  const sales = Number(netSales) || 0;
  const labor = Number(laborCost) || 0;
  if (sales <= 0) return 0;
  return Number(((labor / sales) * 100).toFixed(2));
}

export function calculateYearlyVariance(thisYear, lastYear) {
  return Number(((Number(thisYear) || 0) - (Number(lastYear) || 0)).toFixed(2));
}

export function normalizeRegistersData(rawRegisters) {
  const defaults = INITIAL_WEB_REGISTERS_DATA;
  return REGISTER_KEYS.reduce((acc, key) => {
    const def = defaults[key];
    const station = rawRegisters?.[key] || {};
    acc[key] = {
      ...def,
      ...station,
      bills:
        Array.isArray(station.bills) && station.bills.length > 0
          ? station.bills.map((b) => ({ ...b }))
          : def.bills.map((b) => ({ ...b })),
      coins:
        Array.isArray(station.coins) && station.coins.length > 0
          ? station.coins.map((c) => ({ ...c }))
          : def.coins.map((c) => ({ ...c })),
    };
    return acc;
  }, {});
}

export function normalizeSafeCountData(rawSafeCount) {
  const sc = rawSafeCount || {};
  const bills =
    Array.isArray(sc.bills) && sc.bills.length > 0
      ? sc.bills.map((b) => ({ ...b }))
      : DEFAULT_SAFE_BILLS.map((b) => ({ ...b }));

  const coins =
    Array.isArray(sc.coins) && sc.coins.length > 0
      ? sc.coins.map((c, idx) => {
        const def =
          DEFAULT_SAFE_COINS.find(
            (d) => d.id === c.id || Number(d.denom) === Number(c.denom)
          ) ||
          DEFAULT_SAFE_COINS[idx] ||
          {};
        const name = c.name || c.label || def.name || '';
        const rollDesc = c.rollDesc || c.sublabel || def.rollDesc || '';
        return {
          ...def,
          ...c,
          name,
          label: c.label || name,
          rollDesc,
          sublabel: c.sublabel || rollDesc,
        };
      })
      : DEFAULT_SAFE_COINS.map((c) => ({ ...c }));

  const billsTotal = calculateSafeBillsTotal(bills);
  const coinBreakdown = calculateSafeCoinsBreakdown(coins);
  const computedTotal = Number((billsTotal + coinBreakdown.totalCoins).toFixed(2));
  const priorShiftBaseline = Number(sc.priorShiftBaseline ?? 1000.0);
  const totalSafeCount =
    Number(sc.totalSafeCount) > 0 ? Number(sc.totalSafeCount) : computedTotal;

  return {
    priorShiftBaseline,
    bills,
    coins,
    totalSafeCount,
    variance:
      sc.variance !== undefined && sc.variance !== null
        ? Number(sc.variance)
        : Number((totalSafeCount - priorShiftBaseline).toFixed(2)),
  };
}

export function generateDefaultPendingRecords(filters, storeObj = null) {
  const start = parseDateLocal(filters?.startDate || new Date());
  const end = parseDateLocal(filters?.endDate || start);
  const shiftFilter = filters?.shift || 'All';
  const shiftTypes = shiftFilter === 'All' ? ['Shift 2', 'Shift 1'] : [shiftFilter];

  const dates = [];
  const curr = new Date(start);
  let guard = 0;
  while (curr <= end && guard < 31) {
    dates.push(new Date(curr));
    curr.setDate(curr.getDate() + 1);
    guard += 1;
  }
  dates.reverse();

  const resolvedStore = storeObj || INITIAL_STORES[0];
  const storeId = filters?.store && filters.store !== 'all' ? filters.store : resolvedStore.id;
  const storeName = resolvedStore.name || 'Downtown Bistro (Main)';
  const storeCode = resolvedStore.code || '10101';

  const records = [];
  dates.forEach((d) => {
    const rawDate = formatDateToYMD(d);
    const readableDate = formatUsaDate(d);
    const dayName = getDayName(d);

    shiftTypes.forEach((shiftType) => {
      const shiftCode = buildShiftSlug(storeCode, rawDate, shiftType, storeId);
      records.push({
        id: shiftCode,
        shiftCode,
        date: readableDate,
        rawDate,
        day: dayName,
        storeId,
        storeCode,
        storeName,
        shift: shiftType,
        shiftTiming: SHIFT_TIMINGS[shiftType] || '8:00 AM – 4:00 PM',
        manager: '-',
        status: 'Pending',
        shiftSale: 0.0,
        cashOverShort: 0.0,
        safeCount: 0.0,
        submittedAt: null,
        lastSyncBy: null,
        lastSyncAt: null,
        weather: '-',
        event: '-',
        notes: '',
      });
    });
  });

  return records;
}

function formatWaUsd(val) {
  const num = Number(val) || 0;
  return `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatWaSignedUsd(val) {
  const num = Number(val) || 0;
  const abs = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (num > 0) return `+$${abs}`;
  if (num < 0) return `-$${abs}`;
  return '$0.00';
}

function formatWaTimer(mins, secs) {
  const m = Math.max(0, Number.parseInt(mins, 10) || 0);
  const s = Math.max(0, Math.min(59, Number.parseInt(secs, 10) || 0));
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function buildWhatsAppMessageFromShift(shift, priorShift = null) {
  if (!shift) return '';
  const isShift2 = shift.shift === 'Shift 2';
  const managerName = shift.manager && shift.manager !== '-' ? shift.manager : 'N/A';
  const netSales = Number(shift.overview?.netSales ?? shift.shiftSale ?? 0);
  const laborCost = Number(shift.overview?.laborCost ?? shift.laborCost ?? 0);
  const laborPct = Number(
    shift.overview?.laborPercent ??
    shift.laborPercent ??
    calculateLaborPercent(laborCost, netSales)
  );
  const pulledCars = Number(shift.overview?.pulledCars ?? 0);

  const frontTimer = formatWaTimer(
    shift.overview?.frontTimerMinutes ?? shift.overview?.peakMinutes,
    shift.overview?.frontTimerSeconds ?? shift.overview?.peakSeconds
  );
  const dtTimer = formatWaTimer(shift.overview?.shiftMinutes, shift.overview?.shiftSeconds);
  const carsOver430 = Number(shift.overview?.carsOver430 ?? 0);
  const carsOver430Total = Number(shift.overview?.carsOver430Total ?? 0);
  const dtDisplay = `${dtTimer} ${carsOver430}/${carsOver430Total}%`;

  const safeCount = Number(shift.safeCount?.totalSafeCount ?? shift.safeCount ?? 0);
  const priorSafeTotal = priorShift?.safeCount?.totalSafeCount ?? priorShift?.safeCount;
  const safeVariance =
    priorSafeTotal !== undefined && priorSafeTotal !== null
      ? Number((safeCount - Number(priorSafeTotal)).toFixed(2))
      : Number(shift.safeCount?.variance ?? 0);

  if (!isShift2) {
    return [
      'Shift 1 :',
      managerName,
      `Lunch: ${formatWaUsd(netSales)}`,
      `DT: ${dtDisplay}`,
      `Cars Pulled ${pulledCars}`,
      `Front Timer: ${frontTimer}`,
      `Labor ${laborPct.toFixed(2)}%`,
      `Safe Count: ${formatWaUsd(safeCount)}`,
      `SafeCount Variance: ${formatWaSignedUsd(safeVariance)}`,
    ].join('\n');
  }

  const thisYearSales = Number(shift.overview?.thisYearSales ?? 0);
  const lastYearSales = Number(shift.overview?.lastYearSales ?? 0);
  const yearlyVariance = Number((thisYearSales - lastYearSales).toFixed(2));
  const deposit = Number(shift.totals?.totalCashOnHand ?? 0);
  const overShort = Number(shift.totals?.totalCashOverShort ?? shift.cashOverShort ?? 0);

  const shift1NetSales = Number(priorShift?.overview?.netSales ?? priorShift?.shiftSale ?? 0);
  const shift1LaborCost = Number(priorShift?.overview?.laborCost ?? priorShift?.laborCost ?? 0);
  const totalLaborCost = Number((shift1LaborCost + laborCost).toFixed(2));
  const totalNetSales = shift1NetSales + netSales;
  const totalLaborPct =
    totalNetSales > 0 ? Number(((totalLaborCost / totalNetSales) * 100).toFixed(2)) : 0;
  const lastHourSales = Number(shift.overview?.lastHourSales ?? 0);

  return [
    'Shift 2 :',
    managerName,
    `This Year: ${formatWaUsd(thisYearSales)}`,
    `Last Year: ${formatWaUsd(lastYearSales)}`,
    `Variance: ${formatWaSignedUsd(yearlyVariance)}`,
    `Front Timer: ${frontTimer}`,
    `Deposit: ${formatWaUsd(deposit)}`,
    `Over/Short: ${formatWaSignedUsd(overShort)}`,
    `SafeCount: ${formatWaUsd(safeCount)}`,
    `SafeCount Variance: ${formatWaSignedUsd(safeVariance)}`,
    `Total Labor: ${formatWaUsd(totalLaborCost)} (${totalLaborPct.toFixed(2)}%)`,
    '',
    `Dinner Sales: ${formatWaUsd(netSales)}`,
    `Dinner Labor: ${formatWaUsd(laborCost)} (${laborPct.toFixed(2)}%)`,
    `Dinner DT: ${dtDisplay}`,
    '',
    `Cars Pulled: ${pulledCars}`,
    `Last Hour: ${formatWaUsd(lastHourSales)}`,
  ].join('\n');
}

const COIN_DENOM_BY_ID = {
  quarter: 0.25,
  dime: 0.1,
  nickel: 0.05,
  penny: 0.01,
  'dollar-coin': 1.0,
  'half-dollar': 0.5,
};
const LOOSE_ONLY_COIN_IDS = new Set(['dollar-coin', 'half-dollar']);

function isQuantityEntered(rawQty) {
  if (rawQty === '' || rawQty === null || rawQty === undefined) return false;
  return Number.isFinite(Number(rawQty));
}

function evaluateStockStatus(currentQty, totalChange, minimumLimit) {
  if (!isQuantityEntered(currentQty)) return 'ok';
  const total = Math.max(0, Number(totalChange) || 0);
  const min = Math.max(0, Number(minimumLimit) || 0);
  const qty = Math.max(0, Number(currentQty));
  if (total <= 0 || min <= 0) return 'ok';
  if (qty <= min) return 'low';
  return 'ok';
}

function buildStockMessage(name, status, bringAmount = 0, category = 'coin') {
  const raw = String(name || '').trim();
  const subject = category === 'note' ? `${raw} Bills` : raw.split('·')[0].trim() || raw;
  if (status === 'low') {
    return `${subject} have reached their minimum limit. Please bring $${(Number(bringAmount) || 0).toFixed(2)} to replenish.`;
  }
  return `${subject} are currently within configured threshold levels.`;
}

export function evaluateLocalChangeReport({ safeCountData, changeConfig = null }) {
  const bills = Array.isArray(safeCountData?.bills) ? safeCountData.bills : [];
  const coins = Array.isArray(safeCountData?.coins) ? safeCountData.coins : [];
  const configItems = Array.isArray(changeConfig?.items) ? changeConfig.items : DEFAULT_COIN_CONFIG;

  const noteRows = configItems
    .filter((item) => item.category === 'note')
    .map((item) => {
      const denomVal = Number(item.rollValue) || 0;
      const matchedBill = bills.find(
        (b) =>
          Math.abs((Number(b.denom) || 0) - denomVal) < 0.001 ||
          (b.label && b.label.trim() === item.name.trim())
      );
      const assignedQty = Number(item.totalChange) || 0;
      const minimumLimit = Number(item.minimumLimit) || 0;
      const entered = isQuantityEntered(matchedBill?.qty);
      const currentQty = entered ? Math.max(0, Number(matchedBill?.qty)) : null;
      const status = evaluateStockStatus(currentQty, assignedQty, minimumLimit);
      const shortfallQty = status === 'low' ? Math.max(0, assignedQty - currentQty) : 0;
      const bringAmount = status === 'low' ? Number((shortfallQty * denomVal).toFixed(2)) : 0;
      return {
        id: item.id,
        category: 'note',
        name: item.name,
        sublabel: item.rollLabel || `$${denomVal.toFixed(2)} / note`,
        assignedQty,
        currentQty,
        isEntered: entered,
        minimumLimit,
        shortfallQty,
        bringAmount,
        assignedValue: Number((assignedQty * denomVal).toFixed(2)),
        currentValue: Number((((currentQty ?? 0) * denomVal)).toFixed(2)),
        status,
        message: buildStockMessage(item.name, status, bringAmount, 'note'),
      };
    });

  const coinRows = configItems
    .filter((item) => item.category !== 'note')
    .map((item) => {
      const coinDenom = COIN_DENOM_BY_ID[item.id] ?? 0;
      const hasRolls = !LOOSE_ONLY_COIN_IDS.has(item.id);
      const rollValue = Number(item.rollValue) || coinDenom;
      const shortName = item.name.split('·')[0].trim().toLowerCase();
      const matchedCoin = coins.find(
        (c) =>
          Math.abs((Number(c.denom) || 0) - coinDenom) < 0.001 ||
          (c.name && c.name.toLowerCase().includes(shortName))
      );
      const assignedQty = Number(item.totalChange) || 0;
      const minimumLimit = Number(item.minimumLimit) || 0;
      const rollsEntered = hasRolls && isQuantityEntered(matchedCoin?.rollsQty);
      const looseEntered = isQuantityEntered(matchedCoin?.looseQty);
      const rollsQty = hasRolls ? (rollsEntered ? Math.max(0, Number(matchedCoin?.rollsQty)) : null) : 0;
      const looseQty = looseEntered ? Math.max(0, Number(matchedCoin?.looseQty)) : null;
      const thresholdQty = hasRolls ? rollsQty : looseQty;
      const status = evaluateStockStatus(thresholdQty, assignedQty, minimumLimit);
      const shortfallQty = status === 'low' ? Math.max(0, assignedQty - (thresholdQty ?? 0)) : 0;
      const bringAmount = status === 'low' ? Number((shortfallQty * rollValue).toFixed(2)) : 0;
      return {
        id: item.id,
        category: 'coin',
        name: item.name,
        sublabel:
          item.rollLabel || (hasRolls ? `$${rollValue.toFixed(2)} / roll` : 'Loose coins only'),
        hasRolls,
        assignedQty,
        rollsQty,
        looseQty,
        thresholdQty,
        isEntered: hasRolls ? rollsEntered : looseEntered,
        minimumLimit,
        shortfallQty,
        bringAmount,
        assignedValue: Number((assignedQty * rollValue).toFixed(2)),
        currentValue: Number(
          ((hasRolls ? (rollsQty ?? 0) * rollValue : 0) + (looseQty ?? 0) * coinDenom).toFixed(2)
        ),
        status,
        message: buildStockMessage(item.name, status, bringAmount, 'coin'),
      };
    });

  const allRows = [...coinRows, ...noteRows];
  const triggeredRows = allRows.filter((r) => r.status === 'low');
  const assignedTotal = Number(allRows.reduce((s, r) => s + (r.assignedValue || 0), 0).toFixed(2));
  const totalBills = calculateSafeBillsTotal(bills);
  const coinBreakdown = calculateSafeCoinsBreakdown(coins);
  const currentTotal = Number((totalBills + coinBreakdown.totalCoins).toFixed(2));
  const minimumAlertBringTotal = Number(
    triggeredRows.reduce((s, r) => s + (r.bringAmount || 0), 0).toFixed(2)
  );

  return {
    coinRows,
    noteRows,
    summary: {
      assignedTotal,
      currentTotal,
      totalBills,
      totalCoins: coinBreakdown.totalCoins,
      minimumAlertCount: triggeredRows.length,
      minimumAlertBringTotal,
    },
  };
}

export function buildViewShiftReportData(rawShift) {
  if (!rawShift) return null;

  const registers = normalizeRegistersData(rawShift.registers);
  const completeRegisterDetails = REGISTER_KEYS.map((key) => {
    const reg = registers[key] || {};
    const bills = Array.isArray(reg.bills) ? reg.bills : [];
    const coins = Array.isArray(reg.coins) ? reg.coins : [];
    const billsSum = calculateDenominationTotal(bills);
    const coinsSum = calculateDenominationTotal(coins);
    const calculatedCashOnHand = Number((billsSum + coinsSum).toFixed(2));
    const cashOnHand = Number(reg.cashOnHand) > 0 ? Number(reg.cashOnHand) : calculatedCashOnHand;
    const posCash = Number(reg.cashPerRegister || 0);
    const externalCredit = Number(reg.externalCreditCard ?? reg.externalCredit ?? 0);
    const refund = Number(reg.refund ?? reg.refunds ?? 0);
    const overShort =
      reg.overShort !== undefined && reg.overShort !== null
        ? Number(reg.overShort)
        : Number((cashOnHand - posCash).toFixed(2));

    const denominations = [
      ...bills.map((b) => ({
        id: b.id,
        denom: b.label || `$${Number(b.denom).toFixed(2)}`,
        qty: Number(b.qty) || 0,
        total: Number(((Number(b.denom) || 0) * (Number(b.qty) || 0)).toFixed(2)),
      })),
      ...coins.map((c) => ({
        id: c.id,
        denom: c.label || `$${Number(c.denom).toFixed(2)}`,
        qty: Number(c.qty) || 0,
        total: Number(((Number(c.denom) || 0) * (Number(c.qty) || 0)).toFixed(2)),
      })),
    ];

    return {
      id: reg.id || key,
      name: reg.name || key,
      code: reg.code || key.toUpperCase(),
      type: key,
      cashier: reg.cashier || '-',
      denominations,
      totalBills: billsSum,
      totalCoins: coinsSum,
      cashReported: cashOnHand,
      cashOnHand,
      cashPerRegister: posCash,
      externalCreditCard: externalCredit,
      externalCredit,
      refund,
      refunds: refund,
      overShort,
    };
  });

  const registerReconciliation = completeRegisterDetails.map((d) => ({
    id: d.id,
    register: d.name,
    cashier: d.cashier,
    cashOnHand: d.cashOnHand,
    cashPerRegister: d.cashPerRegister,
    externalCredit: d.externalCredit,
    refund: d.refund,
    overShort: d.overShort,
  }));

  const normalizedSafe = normalizeSafeCountData(
    typeof rawShift.safeCount === 'object'
      ? rawShift.safeCount
      : { totalSafeCount: Number(rawShift.safeCount || 0), priorShiftBaseline: 1000.0 }
  );
  const safeBillsTotal = calculateSafeBillsTotal(normalizedSafe.bills);
  const safeCoinsBreakdown = calculateSafeCoinsBreakdown(normalizedSafe.coins);

  const shiftName = rawShift.shift || 'Shift 1';
  const isShift2 = shiftName === 'Shift 2';
  const netSales = Number(rawShift.overview?.netSales ?? rawShift.shiftSale ?? 0);
  const laborCost = Number(rawShift.overview?.laborCost ?? rawShift.laborCost ?? 0);
  const laborPercent = Number(
    rawShift.overview?.laborPercent ??
    rawShift.laborPercent ??
    calculateLaborPercent(laborCost, netSales)
  );
  const lastHourSales = isShift2 ? Number(rawShift.overview?.lastHourSales ?? 0) : null;
  const traineesCount = Number(rawShift.overview?.traineesCount ?? 0);

  const frontTimerMins = Number(rawShift.overview?.frontTimerMinutes ?? rawShift.overview?.peakMinutes ?? 0);
  const frontTimerSecs = Number(rawShift.overview?.frontTimerSeconds ?? rawShift.overview?.peakSeconds ?? 0);
  const shiftMins = Number(rawShift.overview?.shiftMinutes ?? 145);
  const shiftSecs = Number(rawShift.overview?.shiftSeconds ?? 0);
  const pulledCars = Number(rawShift.overview?.pulledCars ?? 4);
  const carsOver430 = Number(rawShift.overview?.carsOver430 ?? 0);
  const carsOver430Total = Number(rawShift.overview?.carsOver430Total ?? 0);

  const serviceMetrics = [
    {
      metric: 'Front Timer',
      desc: 'Average front counter service time',
      value: `${frontTimerMins} min ${frontTimerSecs} sec`,
    },
    {
      metric: `${shiftName} overall service time`,
      desc: 'Average overall shift service time',
      value: `${shiftMins} min ${shiftSecs} sec`,
    },
    {
      metric: 'Pulled Cars',
      desc: 'Drive-thru vehicles held forward',
      value: `${pulledCars} cars`,
    },
    {
      metric: 'Cars Over 4:30',
      desc: 'Drive-thru cars over 4:30',
      value: `${carsOver430}/${carsOver430Total}`,
    },
  ];

  const aggregatedCashOnHand = registerReconciliation.reduce((s, r) => s + r.cashOnHand, 0);
  const aggregatedOverShort = registerReconciliation.reduce((s, r) => s + r.overShort, 0);

  return {
    id: rawShift.id,
    shiftCode: rawShift.shiftCode || rawShift.id,
    reportName: 'Daily Sales Report',
    shift: shiftName,
    status: rawShift.status || 'Submitted',
    date: formatUsaDate(rawShift.rawDate || rawShift.date),
    rawDate: rawShift.rawDate || formatDateToYMD(rawShift.date),
    shiftTime: rawShift.shiftTime || rawShift.shiftTiming || SHIFT_TIMINGS[shiftName],
    store: rawShift.storeName || rawShift.store || 'Downtown Bistro (Main)',
    storeId: rawShift.storeId || 'STR-001',
    manager: rawShift.manager || '-',
    weather: rawShift.weather || '-',
    event: rawShift.event || '-',
    lastSyncUser: rawShift.lastSyncBy || rawShift.manager || '-',
    lastSyncTime: rawShift.lastSyncAt ? formatUsaDateTime(rawShift.lastSyncAt) : null,
    submittedAt: rawShift.submittedAt,
    timeTakenSeconds: rawShift.timeTakenSeconds,
    timeTakenFormatted: rawShift.timeTakenFormatted,
    kpis: {
      netSales,
      totalCash:
        Number(rawShift.totals?.totalCashOnHand) > 0
          ? Number(rawShift.totals.totalCashOnHand)
          : Number(aggregatedCashOnHand.toFixed(2)),
      overShort:
        rawShift.totals?.totalCashOverShort !== undefined &&
          rawShift.totals?.totalCashOverShort !== null
          ? Number(rawShift.totals.totalCashOverShort)
          : rawShift.cashOverShort !== undefined
            ? Number(rawShift.cashOverShort)
            : Number(aggregatedOverShort.toFixed(2)),
      laborPercent,
    },
    registerReconciliation,
    completeRegisterDetails,
    safeCount: {
      ...normalizedSafe,
      billsTotal: safeBillsTotal,
      rollsTotal: safeCoinsBreakdown.rollsTotal,
      looseTotal: safeCoinsBreakdown.looseTotal,
    },
    salesAndLabor: {
      shift: shiftName,
      netSales,
      laborCost,
      laborPercent,
      lastHourSales,
      traineesCount,
      leadTrainer: rawShift.overview?.leadTrainer || rawShift.manager || '-',
    },
    yearlySales: {
      thisYear: Number(rawShift.overview?.thisYearSales ?? 0),
      lastYear: Number(rawShift.overview?.lastYearSales ?? 0),
      variance: calculateYearlyVariance(
        rawShift.overview?.thisYearSales ?? 0,
        rawShift.overview?.lastYearSales ?? 0
      ),
    },
    serviceMetrics,
    shiftNotes: {
      notes: rawShift.overview?.notes || rawShift.notes || '',
      supervisor: rawShift.manager || '-',
      timestamp: rawShift.submittedAt ? formatUsaDateTime(rawShift.submittedAt) : '',
    },
  };
}
