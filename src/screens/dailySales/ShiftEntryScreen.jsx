import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { OverviewTabSection } from '@/screens/dailySales/components/OverviewTabSection';
import { RegisterTabSection } from '@/screens/dailySales/components/RegisterTabSection';
import { SafeCountTabSection } from '@/screens/dailySales/components/SafeCountTabSection';
import { SelectModal } from '@/screens/dailySales/components/SelectModal';
import {
  checkIsAdminUser,
  DEFAULT_OVERVIEW_DATA,
  formatDateToYMD,
  formatTimeTaken,
  formatUsaDate,
  formatUsaDateTime,
  INITIAL_WEB_REGISTERS_DATA,
  normalizeRegistersData,
  normalizeSafeCountData,
  REGISTER_KEYS,
  REGISTER_LABELS,
  resolveAssignedStore,
  SHIFT_TIMINGS,
} from '@/screens/dailySales/dailySalesUtils';
import { dailySalesService } from '@/services/api/dailySalesService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const ENTRY_TABS = [
  { key: 'register', label: 'REGISTER', icon: 'receipt-outline' },
  { key: 'safecount', label: 'SAFECOUNT', icon: 'shield-checkmark-outline' },
  { key: 'overview', label: 'OVERVIEW', icon: 'eye-outline' },
];

function getFormSnapshot(data) {
  if (!data) return '';
  return JSON.stringify({
    manager: data.manager || '',
    weather: data.weather || '',
    event: data.event || '',
    date: data.date || '',
    shift: data.shift || '',
    shiftTime: data.shiftTime || '',
    storeId: data.storeId || '',
    registers: data.registers || {},
    safeCount: data.safeCount || {},
    overview: data.overview || {},
  });
}

/**
 * Interactive 3-step Shift Entry Workflow mirroring resto-orbit-frontend ShiftEntry.jsx.
 */
export function ShiftEntryScreen({ route, navigation }) {
  const { user } = useAuth();
  const isAdmin = useMemo(() => checkIsAdminUser(user), [user]);
  const assignedStore = useMemo(() => resolveAssignedStore(user), [user]);

  const routeShiftRecord = route.params?.shiftRecord || null;
  const shiftId = route.params?.shiftId || routeShiftRecord?.shiftCode || routeShiftRecord?.id || '';
  const editMode = Boolean(route.params?.editMode);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('register');
  const [activeRegisterKey, setActiveRegisterKey] = useState('front-left');
  const [metaExpanded, setMetaExpanded] = useState(true);

  const [stores, setStores] = useState([]);
  const [managers, setManagers] = useState([]);
  const [cashiers, setCashiers] = useState([]);
  const [storeModalOpen, setStoreModalOpen] = useState(false);
  const [managerModalOpen, setManagerModalOpen] = useState(false);
  const [unsavedModalOpen, setUnsavedModalOpen] = useState(false);
  const [cashierErrors, setCashierErrors] = useState({});
  const [shiftRequireCashier, setShiftRequireCashier] = useState(() =>
    assignedStore?.requireCashier !== undefined && assignedStore?.requireCashier !== null
      ? Boolean(assignedStore.requireCashier)
      : true
  );

  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [isTimingActive, setIsTimingActive] = useState(false);
  const [shift1NetSales, setShift1NetSales] = useState(0);
  const loadedShift1KeyRef = useRef('');
  const initialSnapshotRef = useRef('');
  const isNavigatingAwayRef = useRef(false);
  const scrollRef = useRef(null);

  const [shiftData, setShiftData] = useState(() => ({
    id: shiftId,
    shiftCode: shiftId,
    storeId: routeShiftRecord?.storeId || assignedStore.id,
    storeCode: routeShiftRecord?.storeCode || assignedStore.code,
    storeName: routeShiftRecord?.storeName || assignedStore.name,
    shift: routeShiftRecord?.shift || 'Shift 1',
    date: formatDateToYMD(routeShiftRecord?.rawDate || routeShiftRecord?.date || new Date()),
    shiftTime:
      routeShiftRecord?.shiftTiming ||
      SHIFT_TIMINGS[routeShiftRecord?.shift || 'Shift 1'],
    manager:
      routeShiftRecord?.manager && routeShiftRecord.manager !== '-'
        ? routeShiftRecord.manager
        : '',
    weather:
      routeShiftRecord?.weather && routeShiftRecord.weather !== '-'
        ? routeShiftRecord.weather
        : '',
    event:
      routeShiftRecord?.event && routeShiftRecord.event !== '-'
        ? routeShiftRecord.event
        : '',
    status: routeShiftRecord?.status || 'Pending',
    lastSyncBy: routeShiftRecord?.lastSyncBy || null,
    lastSyncAt: routeShiftRecord?.lastSyncAt || null,
    totalDurationSeconds: 0,
    safeCount: normalizeSafeCountData({ priorShiftBaseline: 1000.0 }),
    registers: normalizeRegistersData(INITIAL_WEB_REGISTERS_DATA),
    overview: { ...DEFAULT_OVERVIEW_DATA },
  }));

  useEffect(() => {
    let mounted = true;
    Promise.all([
      dailySalesService.getStores().catch(() => []),
      dailySalesService.getActiveManagers().catch(() => []),
      dailySalesService.getActiveCashiers().catch(() => []),
    ]).then(([storeList, managerList, cashierList]) => {
      if (!mounted) return;
      const validStores = Array.isArray(storeList) ? storeList : [];
      setStores(validStores);
      setManagers(Array.isArray(managerList) ? managerList : []);
      setCashiers(Array.isArray(cashierList) ? cashierList : []);

      if (!shiftId && validStores.length > 0) {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        setShiftData((prev) => {
          if (uuidRegex.test(String(prev.storeId || ''))) return prev;
          const firstStore = validStores[0];
          return {
            ...prev,
            storeId: firstStore.id,
            storeCode: firstStore.code || prev.storeCode,
            storeName: firstStore.name || prev.storeName,
          };
        });
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!shiftId) {
      initialSnapshotRef.current = getFormSnapshot(shiftData);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    dailySalesService
      .getShiftById(shiftId)
      .then((data) => {
        if (!mounted || !data) return;
        if (data.requireCashier !== undefined && data.requireCashier !== null) {
          setShiftRequireCashier(Boolean(data.requireCashier));
        }
        const resolvedShift = data.shift || 'Shift 1';
        const resolvedStoreId = data.storeId || assignedStore.id;
        const resolvedDate = formatDateToYMD(data.rawDate || data.date || new Date());
        const hasShift1NetSales = data.shift1NetSales !== undefined && data.shift1NetSales !== null;
        const s1NetSales = resolvedShift === 'Shift 2' && hasShift1NetSales ? Number(data.shift1NetSales) || 0 : 0;
        if (resolvedShift === 'Shift 2' && hasShift1NetSales && resolvedStoreId && resolvedDate) {
          loadedShift1KeyRef.current = `${resolvedStoreId}_${resolvedDate}`;
        } else {
          loadedShift1KeyRef.current = '';
        }
        setShift1NetSales(s1NetSales);

        const rawOverview = { ...DEFAULT_OVERVIEW_DATA, ...(data.overview || {}) };
        const s2NetSales = Number(rawOverview.netSales ?? 0) || 0;
        const computedOverview =
          resolvedShift === 'Shift 2'
            ? { ...rawOverview, thisYearSales: Number((s1NetSales + s2NetSales).toFixed(2)) }
            : rawOverview;

        const normalized = {
          id: data.id || shiftId,
          shiftCode: data.shiftCode || shiftId,
          storeId: resolvedStoreId,
          storeCode: data.storeCode || assignedStore.code,
          storeName: data.storeName || assignedStore.name,
          shift: resolvedShift,
          date: resolvedDate,
          shiftTime:
            data.shiftTime ||
            data.shiftTiming ||
            SHIFT_TIMINGS[resolvedShift],
          manager: data.manager && data.manager !== '-' ? data.manager : '',
          weather: data.weather && data.weather !== '-' ? data.weather : '',
          event: data.event && data.event !== '-' ? data.event : '',
          status: data.status || 'Pending',
          lastSyncBy: data.lastSyncBy || null,
          lastSyncAt: data.lastSyncAt || null,
          submittedAt: data.submittedAt || null,
          totalDurationSeconds: Number(data.totalDurationSeconds || 0),
          safeCount: normalizeSafeCountData(data.safeCount),
          registers: normalizeRegistersData(data.registers),
          overview: computedOverview,
        };
        initialSnapshotRef.current = getFormSnapshot(normalized);
        setShiftData(normalized);
      })
      .catch(() => {
        if (!mounted) return;
        initialSnapshotRef.current = getFormSnapshot(shiftData);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shiftId]);

  // Live session timer matching web ShiftEntry.jsx
  useEffect(() => {
    if (loading) return;
    if (shiftData.status === 'Submitted' && !editMode) {
      setIsTimingActive(false);
      return;
    }
    setIsTimingActive(true);
  }, [loading, shiftData.status, editMode]);

  useEffect(() => {
    if (!isTimingActive) return undefined;
    const id = setInterval(() => setSessionSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [isTimingActive]);

  // Dynamically fetch Shift 1 Net Sales when in Shift 2 and store/date/shift changes
  useEffect(() => {
    if (loading) return undefined;
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (shiftData.shift !== 'Shift 2' || !uuidRegex.test(String(shiftData.storeId || '')) || !shiftData.date) {
      if (shiftData.shift !== 'Shift 2') {
        loadedShift1KeyRef.current = '';
        setShift1NetSales(0);
      }
      return undefined;
    }

    const key = `${shiftData.storeId}_${shiftData.date}`;
    if (loadedShift1KeyRef.current === key) {
      return undefined;
    }

    let mounted = true;
    const shift1SlotId = `slot_${shiftData.storeId}_${shiftData.date}_Shift_1`;
    dailySalesService
      .getShiftById(shift1SlotId)
      .then((s1Data) => {
        if (!mounted) return;
        const s1NetSales = Number(s1Data?.overview?.netSales ?? 0) || 0;
        loadedShift1KeyRef.current = key;
        setShift1NetSales(s1NetSales);
        setShiftData((prev) => {
          if (prev.shift !== 'Shift 2') return prev;
          const s2NetSales = Number(prev.overview?.netSales ?? 0) || 0;
          return {
            ...prev,
            overview: {
              ...prev.overview,
              thisYearSales: Number((s1NetSales + s2NetSales).toFixed(2)),
            },
          };
        });
      })
      .catch(() => {
        if (!mounted) return;
        setShift1NetSales(0);
      });

    return () => {
      mounted = false;
    };
  }, [loading, shiftData.shift, shiftData.storeId, shiftData.date]);

  const isFormDirty = useCallback(() => {
    if (!initialSnapshotRef.current) return false;
    return getFormSnapshot(shiftData) !== initialSnapshotRef.current;
  }, [shiftData]);

  // Intercept hardware/header back if unsaved changes exist
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (isNavigatingAwayRef.current || !isFormDirty()) return;
      e.preventDefault();
      setUnsavedModalOpen(true);
    });
    return unsubscribe;
  }, [navigation, isFormDirty]);

  const managerOptions = useMemo(() => {
    const names = managers
      .map((m) =>
        m.firstName || m.lastName
          ? `${m.firstName || ''} ${m.lastName || ''}`.trim()
          : m.name || ''
      )
      .filter(Boolean);
    return Array.from(new Set(names)).map((name) => ({ value: name, label: name }));
  }, [managers]);

  const storeOptions = useMemo(() => {
    const list = [];
    if (shiftData.storeId || shiftData.storeName) {
      list.push({
        value: String(shiftData.storeId || 'current'),
        label: shiftData.storeName || assignedStore.name,
        code: shiftData.storeCode,
      });
    }
    stores.forEach((s) => {
      if (!list.some((item) => String(item.value) === String(s.id))) {
        list.push({
          value: String(s.id),
          label: s.name,
          subtitle: s.code ? `Code #${s.code}` : undefined,
          code: s.code,
          requireCashier: s.requireCashier,
        });
      }
    });
    return list;
  }, [shiftData.storeId, shiftData.storeName, shiftData.storeCode, assignedStore.name, stores]);

  const requireCashier = useMemo(() => {
    const matched = stores.find((s) => String(s.id) === String(shiftData.storeId));
    if (matched && matched.requireCashier !== undefined && matched.requireCashier !== null) {
      return Boolean(matched.requireCashier);
    }
    return shiftRequireCashier;
  }, [stores, shiftData.storeId, shiftRequireCashier]);

  const handleUpdateMetadata = useCallback((fields) => {
    if (fields?.storeId !== undefined) {
      setCashierErrors({});
      const matched = stores.find((s) => String(s.id) === String(fields.storeId));
      if (matched && matched.requireCashier !== undefined && matched.requireCashier !== null) {
        setShiftRequireCashier(Boolean(matched.requireCashier));
      }
    }
    setShiftData((prev) => ({ ...prev, ...fields }));
  }, [stores]);

  const handleUpdateRegister = useCallback((regKey, changes) => {
    if (changes?.cashier !== undefined && String(changes.cashier).trim()) {
      setCashierErrors((prev) => {
        if (!prev[regKey]) return prev;
        const next = { ...prev };
        delete next[regKey];
        return next;
      });
    }
    setShiftData((prev) => ({
      ...prev,
      registers: {
        ...prev.registers,
        [regKey]: {
          ...prev.registers[regKey],
          ...changes,
        },
      },
    }));
  }, []);

  const handleUpdateSafeCount = useCallback((changes) => {
    setShiftData((prev) => ({
      ...prev,
      safeCount: {
        ...prev.safeCount,
        ...changes,
      },
    }));
  }, []);

  const handleUpdateOverview = useCallback(
    (changes) => {
      setShiftData((prev) => {
        const nextOverview = {
          ...prev.overview,
          ...changes,
        };
        if (prev.shift === 'Shift 2' && changes.netSales !== undefined) {
          const s2NetSales = Number(changes.netSales) || 0;
          nextOverview.thisYearSales = Number((shift1NetSales + s2NetSales).toFixed(2));
        }
        return {
          ...prev,
          overview: nextOverview,
        };
      });
    },
    [shift1NetSales]
  );

  function switchTab(nextTab) {
    setActiveTab(nextTab);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }

  function handleBackPress() {
    if (activeTab === 'overview') {
      switchTab('safecount');
      return;
    }
    if (activeTab === 'safecount') {
      switchTab('register');
      return;
    }
    if (isFormDirty()) {
      setUnsavedModalOpen(true);
    } else {
      navigation.goBack();
    }
  }

  function handleNextPress() {
    if (activeTab === 'register') {
      switchTab('safecount');
    } else if (activeTab === 'safecount') {
      switchTab('overview');
    }
  }

  async function handleSaveDraft() {
    setSaving(true);
    setIsTimingActive(false);
    try {
      const totalAccumulated = (Number(shiftData.totalDurationSeconds) || 0) + sessionSeconds;
      const saved = await dailySalesService.saveDraft({
        ...shiftData,
        notes: shiftData.overview?.notes || '',
        sessionDurationSeconds: sessionSeconds,
        totalDurationSeconds: totalAccumulated,
      });
      isNavigatingAwayRef.current = true;
      Alert.alert(
        'Draft Saved',
        `Shift draft saved! Timing paused (${formatTimeTaken(saved?.total_duration_seconds ?? totalAccumulated)} recorded).`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      setIsTimingActive(true);
      Alert.alert('Save Draft Failed', err?.message || 'Unable to save shift draft.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitShift() {
    if (!shiftData.manager || !shiftData.manager.trim()) {
      Alert.alert(
        'Manager Required',
        'Please select or enter the Manager name before submitting the shift.'
      );
      setMetaExpanded(true);
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    if (requireCashier) {
      const missingCashiers = REGISTER_KEYS.filter(
        (key) => !String(shiftData.registers?.[key]?.cashier || '').trim()
      );
      if (missingCashiers.length > 0) {
        const nextErrors = {};
        missingCashiers.forEach((key) => {
          const label = shiftData.registers?.[key]?.name || REGISTER_LABELS[key] || key;
          nextErrors[key] = `Cashier name is required for ${label}.`;
        });
        setCashierErrors(nextErrors);
        const missingNames = missingCashiers
          .map((key) => shiftData.registers?.[key]?.name || REGISTER_LABELS[key] || key)
          .join(', ');
        Alert.alert(
          'Cashier Required',
          `Please select or enter the Cashier name for all registers before submitting (missing: ${missingNames}).`
        );
        setActiveTab('register');
        setActiveRegisterKey(missingCashiers[0]);
        scrollRef.current?.scrollTo({ y: 0, animated: true });
        return;
      }
    }
    setCashierErrors({});

    setSaving(true);
    setIsTimingActive(false);

    try {
      const totalTimeTaken = (Number(shiftData.totalDurationSeconds) || 0) + sessionSeconds;
      const payload = {
        ...shiftData,
        manager: shiftData.manager.trim(),
        notes: shiftData.overview?.notes || '',
        sessionDurationSeconds: sessionSeconds,
        totalDurationSeconds: totalTimeTaken,
        timeTakenSeconds: totalTimeTaken,
      };

      isNavigatingAwayRef.current = true;

      if (editMode && isAdmin) {
        await dailySalesService.updateSubmittedShift(shiftData.id, payload);
        Alert.alert('Shift Updated', 'Submitted shift updated successfully by Admin!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        const submitted = await dailySalesService.submitShift(payload);
        Alert.alert(
          'Shift Submitted',
          `${shiftData.shift} submitted successfully! Time taken: ${formatTimeTaken(submitted?.time_taken_seconds ?? totalTimeTaken)}.`,
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (err) {
      isNavigatingAwayRef.current = false;
      setIsTimingActive(true);
      Alert.alert('Submission Failed', err?.message || 'Unable to submit shift.');
    } finally {
      setSaving(false);
    }
  }

  const activeTitle =
    activeTab === 'register'
      ? 'REGISTER'
      : activeTab === 'safecount'
        ? 'SAFECOUNT'
        : 'OVERVIEW';

  if (loading) {
    return (
      <View style={styles.loaderScreen}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loaderText}>Loading shift details...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.safeArea}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Shift Entry Header Banner */}
        <View style={styles.entryHeader}>
          <View style={styles.entryTitleRow}>
            <Text style={styles.entryTitle}>Shift — {activeTitle}</Text>
            <View style={styles.headerBadges}>
              <StatusBadge label={shiftData.shift} tone="primary" />
              <View style={styles.timerChip}>
                <Ionicons name="timer-outline" size={12} color={colors.primaryDark} />
                <Text style={styles.timerText}>
                  {formatTimeTaken((shiftData.totalDurationSeconds || 0) + sessionSeconds)}
                </Text>
              </View>
            </View>
          </View>
          <Text style={styles.entrySubtitle}>
            {shiftData.shiftTime} · Record cash drawer counts, safe totals & shift overview.
          </Text>
        </View>

        {/* 2. Metadata Card */}
        <AppCard style={styles.metaCard}>
          <Pressable
            onPress={() => setMetaExpanded((prev) => !prev)}
            style={styles.metaHeaderToggle}
          >
            <View style={styles.metaSummaryLeft}>
              <Text style={styles.metaHeading}>Shift Metadata</Text>
              <Text style={styles.metaSummaryText} numberOfLines={1}>
                {formatUsaDate(shiftData.date)} · {shiftData.storeName}
                {shiftData.manager ? ` · ${shiftData.manager}` : ''}
              </Text>
            </View>
            <Ionicons
              name={metaExpanded ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={colors.textSecondary}
            />
          </Pressable>

          {metaExpanded ? (
            <View style={styles.metaBody}>
              {/* Locked Strip: Shift | Date | Time */}
              <View style={styles.lockedGrid}>
                <View style={styles.lockedItem}>
                  <Text style={styles.metaLabel}>SHIFT</Text>
                  <Text style={styles.lockedValue}>{shiftData.shift}</Text>
                </View>
                <View style={styles.lockedItem}>
                  <Text style={styles.metaLabel}>DATE</Text>
                  <Text style={styles.lockedValue}>{formatUsaDate(shiftData.date)}</Text>
                </View>
                <View style={styles.lockedItemWide}>
                  <Text style={styles.metaLabel}>SHIFT TIME</Text>
                  <Text style={styles.lockedValue} numberOfLines={1}>
                    {shiftData.shiftTime}
                  </Text>
                </View>
              </View>

              {/* Store + Manager Row */}
              <View style={styles.metaFieldsRow}>
                <View style={styles.metaHalf}>
                  <Text style={styles.metaLabel}>STORE</Text>
                  <Pressable
                    disabled={!isAdmin}
                    onPress={() => setStoreModalOpen(true)}
                    style={[styles.selectBox, !isAdmin && styles.selectBoxDisabled]}
                  >
                    <Text style={styles.selectText} numberOfLines={1}>
                      {shiftData.storeName}
                    </Text>
                    <Ionicons
                      name={isAdmin ? 'chevron-down' : 'lock-closed-outline'}
                      size={14}
                      color={colors.textMuted}
                    />
                  </Pressable>
                </View>

                <View style={styles.metaHalf}>
                  <Text style={styles.metaLabel}>MANAGER *</Text>
                  <Pressable
                    onPress={() => setManagerModalOpen(true)}
                    style={[
                      styles.selectBox,
                      !shiftData.manager && styles.selectBoxMissing,
                    ]}
                  >
                    <Text
                      style={[
                        styles.selectText,
                        !shiftData.manager && styles.selectPlaceholder,
                      ]}
                      numberOfLines={1}
                    >
                      {shiftData.manager || 'Select manager'}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color={colors.textMuted} />
                  </Pressable>
                </View>
              </View>

              {/* Weather + Event */}
              <View style={styles.metaFieldsRow}>
                <View style={styles.metaHalf}>
                  <Text style={styles.metaLabel}>WEATHER</Text>
                  <TextInput
                    value={shiftData.weather}
                    onChangeText={(txt) => handleUpdateMetadata({ weather: txt })}
                    placeholder="e.g. 71°F · Sunny"
                    placeholderTextColor={colors.textMuted}
                    style={styles.metaInput}
                  />
                </View>
                <View style={styles.metaHalf}>
                  <Text style={styles.metaLabel}>EVENT</Text>
                  <TextInput
                    value={shiftData.event}
                    onChangeText={(txt) => handleUpdateMetadata({ event: txt })}
                    placeholder="e.g. Patio Night"
                    placeholderTextColor={colors.textMuted}
                    style={styles.metaInput}
                  />
                </View>
              </View>

              {shiftData.lastSyncBy ? (
                <View style={styles.syncRow}>
                  <Ionicons name="person-circle-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.syncText}>
                    Last Sync By: {shiftData.lastSyncBy}
                    {shiftData.lastSyncAt ? ` · ${formatUsaDateTime(shiftData.lastSyncAt)}` : ''}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </AppCard>

        {/* 3. Navigation Tabs: REGISTER | SAFECOUNT | OVERVIEW */}
        <View style={styles.tabBar}>
          {ENTRY_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => switchTab(tab.key)}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={active ? colors.primary : colors.textSecondary}
                />
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 4. Active Tab Content */}
        {activeTab === 'register' ? (
          <RegisterTabSection
            activeRegisterKey={activeRegisterKey}
            onRegisterKeyChange={setActiveRegisterKey}
            registersData={shiftData.registers}
            onUpdateRegister={handleUpdateRegister}
            cashierOptions={cashiers}
            requireCashier={requireCashier}
            cashierErrors={cashierErrors}
          />
        ) : null}

        {activeTab === 'safecount' ? (
          <SafeCountTabSection
            safeCountData={shiftData.safeCount}
            onUpdateSafeCount={handleUpdateSafeCount}
            storeId={shiftData.storeId}
            storeName={shiftData.storeName}
            storeCode={shiftData.storeCode}
          />
        ) : null}

        {activeTab === 'overview' ? (
          <OverviewTabSection
            shiftName={shiftData.shift}
            overviewData={shiftData.overview}
            registersData={shiftData.registers}
            safeCountData={shiftData.safeCount}
            onUpdateOverview={handleUpdateOverview}
          />
        ) : null}
      </ScrollView>

      {/* Sticky Footer Action Bar matching ShiftEntryFooterActions.jsx */}
      <View style={styles.footerBar}>
        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={handleBackPress}
          style={({ pressed }) => [styles.footerBackBtn, pressed && styles.pressed]}
        >
          <Ionicons name="arrow-back" size={16} color={colors.textSecondary} />
          <Text style={styles.footerBackText}>Back</Text>
        </Pressable>

        <View style={styles.footerRightGroup}>
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={handleSaveDraft}
            style={({ pressed }) => [styles.footerDraftBtn, pressed && styles.pressed]}
          >
            <Ionicons name="bookmark-outline" size={15} color={colors.primary} />
            <Text style={styles.footerDraftText}>{saving ? 'Saving...' : 'Save Draft'}</Text>
          </Pressable>

          {activeTab === 'overview' ? (
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              onPress={handleSubmitShift}
              style={({ pressed }) => [styles.footerSubmitBtn, pressed && styles.pressed]}
            >
              <Ionicons name="checkmark-circle" size={16} color={colors.textInverse} />
              <Text style={styles.footerPrimaryText}>
                {saving
                  ? 'Submitting...'
                  : editMode
                    ? 'Update Shift'
                    : 'Submit Shift'}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              onPress={handleNextPress}
              style={({ pressed }) => [styles.footerNextBtn, pressed && styles.pressed]}
            >
              <Text style={styles.footerPrimaryText}>Next</Text>
              <Ionicons name="arrow-forward" size={15} color={colors.textInverse} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Store & Manager Modals */}
      <SelectModal
        visible={storeModalOpen}
        onClose={() => setStoreModalOpen(false)}
        title="Select Store"
        options={storeOptions}
        selectedValue={shiftData.storeId}
        onSelect={(val, item) =>
          handleUpdateMetadata({
            storeId: val,
            storeName: item.label,
            storeCode: item.code || shiftData.storeCode,
          })
        }
        searchable
      />

      <SelectModal
        visible={managerModalOpen}
        onClose={() => setManagerModalOpen(false)}
        title="Select Shift Manager"
        options={managerOptions}
        selectedValue={shiftData.manager}
        onSelect={(val) => handleUpdateMetadata({ manager: val })}
        searchable
        allowCustom
        searchPlaceholder="Search or type manager name..."
      />

      {/* Unsaved Changes Confirmation Dialog */}
      <Modal
        visible={unsavedModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setUnsavedModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Unsaved Changes</Text>
            <Text style={styles.modalDesc}>
              You have unsaved changes. Are you sure you want to cancel? All entered data will be
              lost.
            </Text>
            <View style={styles.modalActions}>
              <AppButton
                label="Continue Editing"
                variant="outline"
                onPress={() => setUnsavedModalOpen(false)}
                style={styles.modalBtn}
              />
              <AppButton
                label="Discard & Exit"
                variant="danger"
                onPress={() => {
                  isNavigatingAwayRef.current = true;
                  setUnsavedModalOpen(false);
                  navigation.goBack();
                }}
                style={styles.modalBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loaderScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: spacing.sm,
  },
  loaderText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  entryHeader: {
    marginBottom: spacing.sm,
    gap: 4,
  },
  entryTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  entryTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  headerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
  },
  timerText: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.primaryDark,
  },
  entrySubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  metaCard: {
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  metaHeaderToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  metaSummaryLeft: {
    flex: 1,
  },
  metaHeading: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  metaSummaryText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  metaBody: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
    gap: spacing.xs,
  },
  lockedGrid: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  lockedItem: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    padding: spacing.xs,
  },
  lockedItemWide: {
    flex: 1.5,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    padding: spacing.xs,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.textMuted,
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  lockedValue: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  metaFieldsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  metaHalf: {
    flex: 1,
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 38,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 4,
  },
  selectBoxDisabled: {
    backgroundColor: colors.surfaceMuted,
  },
  selectBoxMissing: {
    borderColor: colors.warningDark,
  },
  selectText: {
    flex: 1,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  selectPlaceholder: {
    color: colors.textMuted,
    fontWeight: typography.weights.regular,
  },
  metaInput: {
    height: 38,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    fontSize: typography.sizes.xs,
    color: colors.textPrimary,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  syncText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    marginBottom: spacing.sm,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: radii.sm,
  },
  tabBtnActive: {
    backgroundColor: colors.primarySoft,
  },
  tabText: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
    letterSpacing: 0.3,
  },
  tabTextActive: {
    color: colors.primaryDark,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.xs,
  },
  footerBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  footerBackText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  footerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  footerDraftBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  footerDraftText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  footerNextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
  },
  footerSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.sm,
    backgroundColor: colors.successAccent,
  },
  footerPrimaryText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textInverse,
  },
  pressed: {
    opacity: 0.84,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(19, 25, 32, 0.5)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  modalTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  modalDesc: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  modalBtn: {
    flex: 1,
    minHeight: 44,
  },
});
