import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppCard } from '@/components/ui/AppCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { APP_ROUTES } from '@/navigation/routes';
import { DailySalesFilterCard } from '@/screens/dailySales/components/DailySalesFilterCard';
import { DailySalesKpiGrid } from '@/screens/dailySales/components/DailySalesKpiGrid';
import { WeatherContextCard } from '@/screens/dailySales/components/WeatherContextCard';
import { WhatsAppReportModal } from '@/screens/dailySales/components/WhatsAppReportModal';
import {
  checkIsAdminUser,
  formatDateToYMD,
  formatUsaDate,
  formatUsaDateTime,
  resolveAssignedStore,
  resolveAssignedStores,
} from '@/screens/dailySales/dailySalesUtils';
import { dailySalesService } from '@/services/api/dailySalesService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { formatCurrency } from '@/utils/formatters';

const STATUS_BADGE_MAP = {
  Submitted: { tone: 'success', icon: 'checkmark-circle' },
  'In Progress': { tone: 'warning', icon: 'time' },
  Draft: { tone: 'warning', icon: 'time' },
  Pending: { tone: 'neutral', icon: 'hourglass-outline' },
};

/**
 * Primary Daily Sales Dashboard mirroring resto-orbit-frontend DailySales.jsx.
 */
export function DailySalesScreen({ navigation }) {
  const { user } = useAuth();
  const isAdmin = useMemo(() => checkIsAdminUser(user), [user]);
  const assignedStore = useMemo(() => resolveAssignedStore(user), [user]);
  const assignedStores = useMemo(() => resolveAssignedStores(user), [user]);
  const defaultStoreFilter = isAdmin || assignedStores.length > 1 ? 'all' : assignedStore.id;

  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [whatsappModal, setWhatsappModal] = useState({ visible: false, data: null });
  const [whatsappLoadingId, setWhatsappLoadingId] = useState(null);

  const [filters, setFilters] = useState(() => {
    const today = new Date();
    return {
      store: defaultStoreFilter,
      shift: 'All',
      startDate: today,
      endDate: today,
    };
  });

  const [dashboardData, setDashboardData] = useState({
    records: [],
    kpis: {
      netSales: 0,
      cashOverShort: 0,
      safeCount: 0,
      totalShifts: 0,
      submittedShifts: 0,
    },
    dailyContext: {
      isSingleDate: true,
      weather: '-',
      event: '-',
    },
    submittedSalesTotal: 0,
    filtersApplied: {
      startDate: formatDateToYMD(new Date()),
      endDate: formatDateToYMD(new Date()),
      isSingleDate: true,
    },
  });

  useEffect(() => {
    dailySalesService
      .getStores()
      .then((list) => {
        if (Array.isArray(list)) setStores(list);
      })
      .catch(() => {
        // fallback handled by storeOptions memo
      });
  }, []);

  const storeOptions = useMemo(() => {
    if (!isAdmin) {
      if (assignedStores.length > 1) {
        return [{ id: 'all', name: 'All Assigned Stores' }, ...assignedStores];
      }
      return [assignedStore];
    }
    const normalized = stores.map((s) => ({
      id: String(s.id),
      name: s.name || s.displayName || 'Store',
      code: s.code,
    }));
    return [{ id: 'all', name: 'All Stores' }, ...normalized];
  }, [isAdmin, assignedStore, assignedStores, stores]);

  const loadDashboard = useCallback(async (appliedFilters, isPullRefresh = false) => {
    if (isPullRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const res = await dailySalesService.getDashboard(appliedFilters);
      if (res) {
        setDashboardData(res);
      }
    } catch (err) {
      Alert.alert('Load Error', err?.message || 'Unable to load daily sales dashboard.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard(filters);
    }, [filters, loadDashboard])
  );

  const handleFilterApply = useCallback((nextFilters) => {
    setFilters(nextFilters);
  }, []);

  const handleResetFilters = useCallback(() => {
    const today = new Date();
    setFilters({
      store: defaultStoreFilter,
      shift: 'All',
      startDate: today,
      endDate: today,
    });
  }, [defaultStoreFilter]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = dashboardData.records || [];

    // Guarantee Shift 1 is always listed before Shift 2 for each date & store
    const groupOrder = new Map();
    const getGroupKey = (r) => `${r.rawDate || r.date || ''}|${r.storeId || r.storeName || ''}`;
    const getShiftRank = (shiftVal) => {
      const s = String(shiftVal || '').toLowerCase();
      if (s.includes('1')) return 1;
      if (s.includes('2')) return 2;
      return 3;
    };
    list.forEach((r, idx) => {
      const key = getGroupKey(r);
      if (!groupOrder.has(key)) groupOrder.set(key, idx);
    });
    const ordered = [...list].sort((a, b) => {
      const groupDiff = groupOrder.get(getGroupKey(a)) - groupOrder.get(getGroupKey(b));
      if (groupDiff !== 0) return groupDiff;
      return getShiftRank(a.shift) - getShiftRank(b.shift);
    });

    if (!q) return ordered;
    return ordered.filter(
      (r) =>
        String(r.storeName || '').toLowerCase().includes(q) ||
        String(r.manager || '').toLowerCase().includes(q) ||
        String(r.date || '').toLowerCase().includes(q) ||
        String(r.day || '').toLowerCase().includes(q) ||
        String(r.shift || '').toLowerCase().includes(q) ||
        String(r.status || '').toLowerCase().includes(q)
    );
  }, [dashboardData.records, searchQuery]);

  const submittedCount = useMemo(
    () => (dashboardData.records || []).filter((r) => r.status === 'Submitted').length,
    [dashboardData.records]
  );

  const tableTitle = useMemo(() => {
    const fa = dashboardData.filtersApplied;
    if (fa?.isSingleDate || fa?.startDate === fa?.endDate) {
      return `Daily Shift Records · ${formatUsaDate(fa?.startDate)}`;
    }
    if (fa?.startDate && fa?.endDate) {
      return `Daily Shift Records · ${formatUsaDate(fa.startDate)} to ${formatUsaDate(fa.endDate)}`;
    }
    return 'Daily Shift Records';
  }, [dashboardData.filtersApplied]);

  const storeLabel = useMemo(() => {
    if (filters.store === 'all') return 'All stores';
    return (
      storeOptions.find((s) => String(s.id) === String(filters.store))?.name ||
      assignedStore.name
    );
  }, [filters.store, storeOptions, assignedStore.name]);

  const openShiftEntry = useCallback(
    async (item, editMode = false) => {
      const targetId = item.shiftCode || item.id;
      if (!editMode) {
        try {
          if (item.status === 'Pending' && item.storeId) {
            await dailySalesService.startTiming(item);
          } else if (item.status === 'In Progress' && targetId) {
            await dailySalesService.resumeTiming(targetId);
          }
        } catch {
          // Do not block navigation if timing call fails offline
        }
      }
      navigation.navigate(APP_ROUTES.SHIFT_ENTRY, {
        shiftId: targetId,
        shiftRecord: item,
        editMode,
      });
    },
    [navigation]
  );

  const openViewShift = useCallback(
    (item) => {
      navigation.navigate(APP_ROUTES.VIEW_SHIFT, {
        shiftId: item.shiftCode || item.id,
        shiftRecord: item,
      });
    },
    [navigation]
  );

  const handleOpenWhatsApp = useCallback(async (item) => {
    const targetId = item.shiftCode || item.id;
    setWhatsappLoadingId(targetId);
    try {
      const report = await dailySalesService.getWhatsAppReport(targetId);
      setWhatsappModal({ visible: true, data: report });
    } catch (err) {
      Alert.alert('WhatsApp Report', err?.message || 'Failed to generate WhatsApp report.');
    } finally {
      setWhatsappLoadingId(null);
    }
  }, []);

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <Text style={styles.pageSubtitle}>
        Real-time daily restaurant revenue, shift performance, cash drawer reconciliation & registers.
      </Text>

      {/* 1. Filters Card (Submit-to-apply + Reset) */}
      <DailySalesFilterCard
        filters={filters}
        isAdmin={isAdmin}
        assignedStore={assignedStore}
        storeOptions={storeOptions}
        onFilterApply={handleFilterApply}
        onReset={handleResetFilters}
        loading={loading}
      />

      {/* 2. Weather & Event Daily Context Card */}
      <WeatherContextCard
        weather={dashboardData.dailyContext?.weather || '-'}
        event={dashboardData.dailyContext?.event || '-'}
        isSingleDate={Boolean(dashboardData.dailyContext?.isSingleDate)}
      />

      {/* 3. KPI Cards */}
      <DailySalesKpiGrid
        summaryData={{
          ...dashboardData.kpis,
          storeLabel,
        }}
      />

      {/* 4. Shift Records Header + Search */}
      <View style={styles.recordsHeaderRow}>
        <Text style={styles.sectionTitle} numberOfLines={1}>
          {tableTitle}
        </Text>
        <StatusBadge label={`${filteredRecords.length} Records`} tone="primary" />
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search records..."
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          style={styles.searchInput}
        />
        {searchQuery ? (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {loading && filteredRecords.length === 0 ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading shift records...</Text>
        </View>
      ) : null}
    </View>
  );

  const renderFooter = () => (
    <AppCard style={styles.totalFooterCard}>
      <View style={styles.totalFooterLeft}>
        <Text style={styles.totalFooterTitle}>SUBMITTED SALES TOTAL</Text>
        <View style={styles.submittedChip}>
          <Text style={styles.submittedChipText}>{submittedCount} SHIFTS SUBMITTED</Text>
        </View>
      </View>
      <Text style={styles.totalFooterAmount}>
        {formatCurrency(dashboardData.submittedSalesTotal || 0)}
      </Text>
    </AppCard>
  );

  const renderShiftCard = ({ item }) => {
    const status = item.status === 'Draft' ? 'In Progress' : item.status;
    const isSubmitted = status === 'Submitted';
    const isInProgress = status === 'In Progress';
    const isPending = status === 'Pending';
    const badgeMeta = STATUS_BADGE_MAP[status] || STATUS_BADGE_MAP.Pending;
    const targetKey = item.shiftCode || item.id;
    const isWaLoading = whatsappLoadingId === targetKey;

    return (
      <AppCard style={styles.recordCard}>
        {/* Top Row: Date/Day + Shift + Status */}
        <View style={styles.recordTopRow}>
          <View style={styles.recordTitleWrap}>
            <View style={styles.shiftTitleLine}>
              <Text style={styles.shiftTitle}>{item.shift}</Text>
              <Text style={styles.dotSep}>•</Text>
              <Text style={styles.dateTitle}>{formatUsaDate(item.date || item.rawDate)}</Text>
              <Text style={styles.dayText}>({item.day})</Text>
            </View>
            <Text style={styles.timingText}>
              {item.shiftTiming}
              {(isAdmin || assignedStores.length > 1) && item.storeName ? `  ·  ${item.storeName}` : ''}
            </Text>
          </View>

          <StatusBadge label={status} tone={badgeMeta.tone} />
        </View>

        {/* Middle Row: Manager & Shift Sale */}
        <View style={styles.recordInfoRow}>
          <View style={styles.infoCol}>
            <Text style={styles.infoLabel}>MANAGER</Text>
            <Text style={styles.infoValue} numberOfLines={1}>
              {item.manager && item.manager !== '-' ? item.manager : '-'}
            </Text>
          </View>

          <View style={styles.infoColRight}>
            <Text style={styles.infoLabel}>SHIFT SALE</Text>
            <Text style={[styles.saleValue, isPending && styles.pendingDash]}>
              {isPending ? '-' : formatCurrency(item.shiftSale || 0)}
            </Text>
          </View>
        </View>

        {isSubmitted && item.submittedAt ? (
          <View style={styles.submittedMetaRow}>
            <Ionicons name="checkmark-done-outline" size={14} color={colors.successAccent} />
            <Text style={styles.submittedMetaText}>
              Submitted at: {formatUsaDateTime(item.submittedAt)}
            </Text>
          </View>
        ) : null}

        {/* Action Row matching DailyShiftRecordsTable.jsx */}
        <View style={styles.actionFooter}>
          {isPending ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => openShiftEntry(item, false)}
              style={({ pressed }) => [styles.startBtn, pressed && styles.pressed]}
            >
              <Ionicons name="play" size={14} color={colors.textInverse} />
              <Text style={styles.actionBtnText}>Start</Text>
            </Pressable>
          ) : null}

          {isInProgress ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => openShiftEntry(item, false)}
              style={({ pressed }) => [styles.resumeBtn, pressed && styles.pressed]}
            >
              <Ionicons name="refresh" size={14} color={colors.textInverse} />
              <Text style={styles.actionBtnText}>Resume</Text>
            </Pressable>
          ) : null}

          {isSubmitted ? (
            <View style={styles.submittedActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => openViewShift(item)}
                style={({ pressed }) => [styles.iconActionBtn, pressed && styles.pressed]}
              >
                <Ionicons name="eye-outline" size={16} color={colors.primary} />
                <Text style={styles.iconActionLabel}>View</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={isWaLoading}
                onPress={() => handleOpenWhatsApp(item)}
                style={({ pressed }) => [styles.waActionBtn, pressed && styles.pressed]}
              >
                {isWaLoading ? (
                  <ActivityIndicator size="small" color={colors.successAccent} />
                ) : (
                  <>
                    <Ionicons name="logo-whatsapp" size={16} color={colors.successAccent} />
                    <Text style={styles.waActionLabel}>WhatsApp</Text>
                  </>
                )}
              </Pressable>

              {isAdmin ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openShiftEntry(item, true)}
                  style={({ pressed }) => [styles.editActionBtn, pressed && styles.pressed]}
                >
                  <Ionicons name="create-outline" size={16} color={colors.primaryDark} />
                  <Text style={styles.editActionLabel}>Edit</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      </AppCard>
    );
  };

  return (
    <ScreenContainer edges={['left', 'right']}>
      <FlatList
        data={filteredRecords}
        keyExtractor={(item) => item.shiftCode || item.id}
        renderItem={renderShiftCard}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              icon="calendar-outline"
              title="No shift records found"
              subtitle="Adjust date, store, shift, or search filters and tap Submit."
            />
          ) : null
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadDashboard(filters, true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />

      <WhatsAppReportModal
        visible={whatsappModal.visible}
        data={whatsappModal.data}
        onClose={() => setWhatsappModal({ visible: false, data: null })}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: spacing.xl,
  },
  headerBlock: {
    marginBottom: spacing.xs,
  },
  pageSubtitle: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  recordsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    flex: 1,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    minHeight: 42,
    marginBottom: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.textPrimary,
    paddingVertical: spacing.xs,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  loadingText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  recordCard: {
    padding: spacing.sm,
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  recordTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  recordTitleWrap: {
    flex: 1,
  },
  shiftTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  shiftTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  dotSep: {
    color: colors.textMuted,
    fontWeight: typography.weights.bold,
  },
  dateTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  dayText: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  timingText: {
    marginTop: 2,
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  recordInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
  },
  infoCol: {
    flex: 1,
    marginRight: spacing.sm,
  },
  infoColRight: {
    alignItems: 'flex-end',
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.textMuted,
    letterSpacing: 0.4,
  },
  infoValue: {
    marginTop: 2,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  saleValue: {
    marginTop: 2,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  pendingDash: {
    color: colors.textMuted,
  },
  submittedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  submittedMetaText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  actionFooter: {
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.sm,
    minWidth: 104,
  },
  resumeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.warningDark,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.sm,
    minWidth: 104,
  },
  actionBtnText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textInverse,
  },
  submittedActions: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.xs,
  },
  iconActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  iconActionLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.primary,
  },
  waActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radii.sm,
    backgroundColor: colors.successSoft,
  },
  waActionLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.successAccent,
  },
  editActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radii.sm,
    backgroundColor: colors.primarySoft,
  },
  editActionLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.primaryDark,
  },
  totalFooterCard: {
    marginTop: spacing.xs,
    padding: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  totalFooterLeft: {
    gap: 4,
    flex: 1,
  },
  totalFooterTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    letterSpacing: 0.4,
  },
  submittedChip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.successSoft,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radii.full,
  },
  submittedChipText: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.successAccent,
  },
  totalFooterAmount: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  pressed: {
    opacity: 0.84,
  },
});
