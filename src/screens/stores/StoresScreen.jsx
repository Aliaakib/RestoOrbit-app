import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { ActionMenuSheet } from '@/components/ui/ActionMenuSheet';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppInput } from '@/components/ui/AppInput';
import { ConfirmDialogModal } from '@/components/ui/ConfirmDialogModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { MobileModalSheet } from '@/components/ui/MobileModalSheet';
import { ModulePermissionsModal } from '@/components/ui/ModulePermissionsModal';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { storeService } from '@/services/api/storeService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { StoreCoinConfigModal } from './components/StoreCoinConfigModal';
import { StoreShiftTimingModal } from './components/StoreShiftTimingModal';

const STATUS_FILTERS = ['All', 'Active', 'Inactive'];
const CODE_REGEX = /^\d{5}$/;

/**
 * Multi-Store / Branch Management screen mirroring resto-orbit-frontend StoreList.jsx.
 * Includes Add/Edit Store, Status Toggle, Module Permissions, Shift Timing,
 * Coin & Change Config, and Delete Store.
 */
export function StoresScreen() {
  const [stores, setStores] = useState([]);
  const [stats, setStats] = useState({ totalStores: 0, activeStores: 0, inactiveStores: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Add / Edit Store Modal
  const [storeModalVisible, setStoreModalVisible] = useState(false);
  const [storeToEdit, setStoreToEdit] = useState(null);
  const [savingStore, setSavingStore] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    country: 'United States',
    state: '',
    city: '',
    address: '',
    phone: '',
    isActive: true,
    requireCashier: true,
  });
  const [formErrors, setFormErrors] = useState({});

  // Action Modals
  const [statusStore, setStatusStore] = useState(null);
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  const [permissionStore, setPermissionStore] = useState(null);
  const [shiftTimingStore, setShiftTimingStore] = useState(null);
  const [coinConfigStore, setCoinConfigStore] = useState(null);

  const [deleteStoreTarget, setDeleteStoreTarget] = useState(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const [actionSheetStore, setActionSheetStore] = useState(null);

  const loadStores = useCallback(async (isPullRefresh = false) => {
    if (isPullRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await storeService.getStores({ limit: 100 });
      const list = (res?.stores || []).filter(Boolean);
      setStores(list);
      if (res?.stats) {
        setStats(res.stats);
      } else {
        const active = list.filter((s) => s.isActive === 1 || s.status === 'active').length;
        setStats({ totalStores: list.length, activeStores: active, inactiveStores: list.length - active });
      }
    } catch (err) {
      Alert.alert('Load Error', err?.message || 'Unable to load stores.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStores();
  }, [loadStores]);

  const filteredStores = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stores.filter((s) => {
      if (!s) return false;
      const isActive = s.isActive === 1 || s.status === 'active' || s.status === 'Active';
      if (statusFilter === 'Active' && !isActive) return false;
      if (statusFilter === 'Inactive' && isActive) return false;
      if (!q) return true;
      return (
        (s.name || '').toLowerCase().includes(q) ||
        String(s.code || '').toLowerCase().includes(q) ||
        (s.address || '').toLowerCase().includes(q) ||
        (s.city || '').toLowerCase().includes(q) ||
        (s.state || '').toLowerCase().includes(q)
      );
    });
  }, [stores, searchQuery, statusFilter]);

  function openAddModal() {
    setStoreToEdit(null);
    setFormData({
      name: '',
      code: '',
      country: 'United States',
      state: '',
      city: '',
      address: '',
      phone: '',
      isActive: true,
      requireCashier: true,
    });
    setFormErrors({});
    setStoreModalVisible(true);
  }

  function openEditModal(store) {
    setStoreToEdit(store);
    setFormData({
      name: store.name || '',
      code: store.code ? String(store.code) : '',
      country: store.country || 'United States',
      state: store.state || '',
      city: store.city || '',
      address: store.address || '',
      phone: store.phone || store.phoneNumber || '',
      isActive: store.isActive === 1 || store.status === 'active' || store.status === 'Active',
      requireCashier:
        store.requireCashier !== undefined && store.requireCashier !== null
          ? Boolean(store.requireCashier)
          : true,
    });
    setFormErrors({});
    setStoreModalVisible(true);
  }

  function generateRandomCode() {
    const code = String(Math.floor(10000 + Math.random() * 90000));
    setFormData((p) => ({ ...p, code }));
    setFormErrors((e) => ({ ...e, code: undefined }));
  }

  function validateStoreForm() {
    const errs = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errs.name = 'Store name must be at least 2 characters';
    }
    if (!CODE_REGEX.test(formData.code.trim())) {
      errs.code = 'Store code must be strictly 5 numeric digits';
    }
    if (!formData.country.trim()) errs.country = 'Country is required';
    if (!formData.state.trim()) errs.state = 'State / Province is required';
    if (!formData.city.trim()) errs.city = 'City is required';
    if (!formData.address.trim() || formData.address.trim().length < 5) {
      errs.address = 'Store address must be at least 5 characters';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSaveStore() {
    if (!validateStoreForm()) return;
    setSavingStore(true);
    try {
      const payload = {
        name: formData.name.trim(),
        code: formData.code.trim(),
        country: formData.country.trim(),
        state: formData.state.trim() || null,
        city: formData.city.trim() || null,
        address: formData.address.trim(),
        phone: formData.phone.trim() || null,
        isActive: formData.isActive ? 1 : 0,
        requireCashier: Boolean(formData.requireCashier),
      };
      if (storeToEdit) {
        await storeService.updateStore(storeToEdit.id, payload);
        Alert.alert('Success', 'Store updated successfully.');
      } else {
        await storeService.createStore(payload);
        Alert.alert('Success', 'Store created successfully.');
      }
      setStoreModalVisible(false);
      await loadStores(true);
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save store.');
    } finally {
      setSavingStore(false);
    }
  }

  async function handleConfirmStatus() {
    if (!statusStore) return;
    const isCurrentlyActive = statusStore.isActive === 1 || statusStore.status === 'active';
    setStatusSubmitting(true);
    try {
      await storeService.changeStoreStatus(statusStore.id, isCurrentlyActive ? 0 : 1);
      setStatusStore(null);
      await loadStores(true);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to update store status.');
    } finally {
      setStatusSubmitting(false);
    }
  }

  const loadStoreModules = useCallback(async () => {
    if (!permissionStore) return { modules: [] };
    return await storeService.getStoreModules(permissionStore.id);
  }, [permissionStore]);

  async function handleSaveStoreModules(moduleKeys) {
    if (!permissionStore) return;
    await storeService.updateStoreModules(permissionStore.id, moduleKeys);
    await loadStores(true);
  }

  async function handleSaveShiftTiming(storeId, schedule) {
    await storeService.updateStoreShiftTiming(storeId, schedule);
    Alert.alert('Saved', 'Shift timings updated successfully.');
    await loadStores(true);
  }

  async function handleConfirmDelete() {
    if (!deleteStoreTarget) return;
    setDeleteSubmitting(true);
    try {
      await storeService.deleteStore(deleteStoreTarget.id);
      setDeleteStoreTarget(null);
      await loadStores(true);
    } catch (err) {
      Alert.alert('Delete Failed', err?.message || 'Unable to delete store.');
    } finally {
      setDeleteSubmitting(false);
    }
  }

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.topActionsRow}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>Store Branches</Text>
          <Text style={styles.subtitle}>Manage locations, codes, shifts & configs</Text>
        </View>
        <AppButton label="+ Add Store" onPress={openAddModal} style={styles.addBtn} />
      </View>

      {/* Compact Unified Summary Strip */}
      <AppCard style={styles.summaryStrip}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{stats.totalStores}</Text>
          <Text style={styles.summaryLabel}>Total</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.successAccent }]}>{stats.activeStores}</Text>
          <Text style={styles.summaryLabel}>Active</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.dangerAccent }]}>{stats.inactiveStores}</Text>
          <Text style={styles.summaryLabel}>Inactive</Text>
        </View>
      </AppCard>

      <SearchFilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search branch name, 5-digit code, city..."
        filterOptions={STATUS_FILTERS}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />
    </View>
  );

  const renderStoreCard = ({ item }) => {
    if (!item) return null;
    const isActive = item.isActive === 1 || item.status === 'active' || item.status === 'Active';
    const isPrimary = item.isPrimary === 1 || item.isHeadquarters;
    const locationLine = [item.city, item.state, item.country].filter(Boolean).join(', ');

    return (
      <AppCard style={styles.storeCard}>
        <View style={styles.cardTop}>
          <View style={styles.storeIconWrap}>
            <Ionicons name="storefront" size={20} color={colors.primary} />
          </View>
          <View style={styles.storeInfo}>
            <View style={styles.titleRow}>
              <Text style={styles.storeName} numberOfLines={1}>{item.name}</Text>
              <View style={styles.codeBadge}>
                <Text style={styles.codeBadgeText}>#{item.code}</Text>
              </View>
              {isPrimary ? <StatusBadge label="Primary" tone="primary" /> : null}
            </View>
            <Text style={styles.addressText} numberOfLines={2}>{item.address}</Text>
            {locationLine ? <Text style={styles.locationText} numberOfLines={1}>{locationLine}</Text> : null}
            {item.phone ? <Text style={styles.phoneText}>{item.phone}</Text> : null}
          </View>
          <View style={styles.cardTopRight}>
            <StatusBadge label={isActive ? 'Active' : 'Inactive'} tone={isActive ? 'success' : 'danger'} />
            <Pressable
              accessibilityLabel="Store Actions"
              onPress={() => setActionSheetStore(item)}
              hitSlop={8}
              style={({ pressed }) => [styles.moreBtn, pressed && styles.pressed]}
            >
              <Ionicons name="ellipsis-vertical" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Clean 2-Button Footer: Quick Edit + More Actions */}
        <View style={styles.cardFooter}>
          <Pressable
            onPress={() => openEditModal(item)}
            style={({ pressed }) => [styles.footerBtn, pressed && styles.pressed]}
          >
            <Ionicons name="create-outline" size={15} color={colors.primary} />
            <Text style={[styles.footerBtnText, { color: colors.primary }]}>Edit Store</Text>
          </Pressable>
          <View style={styles.footerDivider} />
          <Pressable
            onPress={() => setActionSheetStore(item)}
            style={({ pressed }) => [styles.footerBtn, pressed && styles.pressed]}
          >
            <Ionicons name="options-outline" size={15} color={colors.textSecondary} />
            <Text style={styles.footerBtnText}>Manage & Actions</Text>
          </Pressable>
        </View>
      </AppCard>
    );
  };

  return (
    <ScreenContainer edges={['left', 'right']}>
      {loading && stores.length === 0 ? (
        <View style={styles.centerLoader}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loaderText}>Loading stores...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredStores}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderStoreCard}
          ListHeaderComponent={renderHeader}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadStores(true)}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="business-outline"
              title="No stores found"
              subtitle="Add a new store branch or adjust your filters."
            />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* 1. Add / Edit Store Modal */}
      <MobileModalSheet
        visible={storeModalVisible}
        onClose={() => setStoreModalVisible(false)}
        title={storeToEdit ? 'Edit Store' : 'Add New Store'}
        subtitle={
          storeToEdit
            ? 'Update store branch information, code, and operating status'
            : 'Create a new restaurant branch location with a 5-digit POS code'
        }
        primaryLabel={storeToEdit ? 'Update Store' : 'Create Store'}
        onPrimaryPress={handleSaveStore}
        loading={savingStore}
      >
        <AppInput
          label="Store Name *"
          value={formData.name}
          onChangeText={(val) => setFormData((p) => ({ ...p, name: val }))}
          placeholder="e.g. Downtown Bistro"
          error={formErrors.name}
          autoCapitalize="words"
        />

        <View style={styles.codeRow}>
          <View style={styles.codeInputWrap}>
            <AppInput
              label="5-Digit Store Code *"
              value={formData.code}
              onChangeText={(val) =>
                setFormData((p) => ({ ...p, code: val.replace(/\D/g, '').slice(0, 5) }))
              }
              placeholder="e.g. 10101"
              keyboardType="numeric"
              maxLength={5}
              error={formErrors.code}
            />
          </View>
          <Pressable onPress={generateRandomCode} style={styles.genBtn}>
            <Ionicons name="refresh" size={16} color={colors.primary} />
            <Text style={styles.genBtnText}>Generate</Text>
          </Pressable>
        </View>

        <View style={styles.twoColRow}>
          <View style={styles.colHalf}>
            <AppInput
              label="Country *"
              value={formData.country}
              onChangeText={(val) => setFormData((p) => ({ ...p, country: val }))}
              placeholder="e.g. United States"
              error={formErrors.country}
            />
          </View>
          <View style={styles.colHalf}>
            <AppInput
              label="State / Province *"
              value={formData.state}
              onChangeText={(val) => setFormData((p) => ({ ...p, state: val }))}
              placeholder="e.g. Texas"
              error={formErrors.state}
            />
          </View>
        </View>

        <View style={styles.twoColRow}>
          <View style={styles.colHalf}>
            <AppInput
              label="City *"
              value={formData.city}
              onChangeText={(val) => setFormData((p) => ({ ...p, city: val }))}
              placeholder="e.g. Jasper"
              error={formErrors.city}
            />
          </View>
          <View style={styles.colHalf}>
            <AppInput
              label="Phone Number"
              value={formData.phone}
              onChangeText={(val) => setFormData((p) => ({ ...p, phone: val }))}
              placeholder="+1 (555) 123-4567"
              keyboardType="phone-pad"
            />
          </View>
        </View>

        <AppInput
          label="Store Address *"
          value={formData.address}
          onChangeText={(val) => setFormData((p) => ({ ...p, address: val }))}
          placeholder="Street address, suite, zip..."
          error={formErrors.address}
          multiline
        />

        <View style={styles.statusSwitchCard}>
          <View style={styles.statusSwitchTextWrap}>
            <Text style={styles.statusSwitchTitle}>Store Status</Text>
            <Text style={styles.statusSwitchSub}>
              {formData.isActive
                ? 'Branch is active and visible in Daily Sales & POS'
                : 'Branch is inactive and hidden from active operations'}
            </Text>
          </View>
          <Switch
            value={formData.isActive}
            onValueChange={(val) => setFormData((p) => ({ ...p, isActive: val }))}
            trackColor={{ false: colors.border, true: colors.success }}
            thumbColor={colors.textInverse}
          />
        </View>

        <View style={styles.statusSwitchCard}>
          <View style={styles.statusSwitchTextWrap}>
            <Text style={styles.statusSwitchTitle}>Cashier Name in Shift Entry</Text>
            <Text style={styles.statusSwitchSub}>
              {formData.requireCashier
                ? 'Mandatory (ON) — Cashier name required for all 3 registers'
                : 'Disabled (OFF) — Cashier input blocked with alert in Shift Entry'}
            </Text>
          </View>
          <Switch
            value={formData.requireCashier}
            onValueChange={(val) => setFormData((p) => ({ ...p, requireCashier: val }))}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.textInverse}
          />
        </View>
      </MobileModalSheet>

      {/* 2. Change Store Status Dialog */}
      <ConfirmDialogModal
        visible={Boolean(statusStore)}
        onClose={() => setStatusStore(null)}
        onConfirm={handleConfirmStatus}
        loading={statusSubmitting}
        tone={statusStore?.isActive === 1 || statusStore?.status === 'active' ? 'warning' : 'success'}
        icon={statusStore?.isActive === 1 || statusStore?.status === 'active' ? 'ban-outline' : 'checkmark-circle-outline'}
        title={
          statusStore?.isActive === 1 || statusStore?.status === 'active'
            ? 'Deactivate Store?'
            : 'Activate Store?'
        }
        message={
          statusStore
            ? `Are you sure you want to ${
                statusStore?.isActive === 1 || statusStore?.status === 'active' ? 'deactivate' : 'activate'
              } "${statusStore?.name || ''}"?`
            : ''
        }
        confirmLabel={
          statusStore?.isActive === 1 || statusStore?.status === 'active' ? 'Deactivate' : 'Activate'
        }
      />

      {/* 3. Store Module Permissions Modal */}
      <ModulePermissionsModal
        visible={Boolean(permissionStore)}
        onClose={() => setPermissionStore(null)}
        title="Store Module Permissions"
        subtitle={permissionStore ? `${permissionStore.name} (#${permissionStore.code})` : ''}
        loadModules={loadStoreModules}
        onSaveModules={handleSaveStoreModules}
      />

      {/* 4. Store Shift Timing Modal */}
      <StoreShiftTimingModal
        visible={Boolean(shiftTimingStore)}
        onClose={() => setShiftTimingStore(null)}
        store={shiftTimingStore}
        onSaveShiftTiming={handleSaveShiftTiming}
      />

      {/* 5. Store Coin & Change Config Modal */}
      <StoreCoinConfigModal
        visible={Boolean(coinConfigStore)}
        onClose={() => setCoinConfigStore(null)}
        store={coinConfigStore}
      />

      {/* 6. Delete Store Dialog */}
      <ConfirmDialogModal
        visible={Boolean(deleteStoreTarget)}
        onClose={() => setDeleteStoreTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleteSubmitting}
        tone="danger"
        icon="trash-outline"
        title="Delete Store?"
        message={
          deleteStoreTarget
            ? `Are you sure you want to delete "${deleteStoreTarget.name}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Store"
      />

      {/* Store Actions Bottom Sheet */}
      <ActionMenuSheet
        visible={Boolean(actionSheetStore)}
        onClose={() => setActionSheetStore(null)}
        title={actionSheetStore?.name || ''}
        subtitle={actionSheetStore?.code ? `Store #${actionSheetStore.code}` : ''}
        actions={
          actionSheetStore
            ? [
                {
                  key: 'edit',
                  label: 'Edit Store Details',
                  description: 'Update name, 5-digit code, address & contact',
                  icon: 'create-outline',
                  onPress: () => openEditModal(actionSheetStore),
                },
                {
                  key: 'status',
                  label:
                    actionSheetStore.isActive === 1 || actionSheetStore.status === 'active'
                      ? 'Deactivate Store'
                      : 'Activate Store',
                  description:
                    actionSheetStore.isActive === 1 || actionSheetStore.status === 'active'
                      ? 'Pause store branch operations'
                      : 'Resume store branch operations',
                  icon:
                    actionSheetStore.isActive === 1 || actionSheetStore.status === 'active'
                      ? 'ban-outline'
                      : 'checkmark-circle-outline',
                  tone:
                    actionSheetStore.isActive === 1 || actionSheetStore.status === 'active'
                      ? 'warning'
                      : 'success',
                  onPress: () => setStatusStore(actionSheetStore),
                },
                {
                  key: 'modules',
                  label: 'Module Permissions',
                  description: 'Enable or disable POS, KDS, Sales & modules',
                  icon: 'shield-checkmark-outline',
                  color: colors.info,
                  onPress: () => setPermissionStore(actionSheetStore),
                },
                {
                  key: 'shifts',
                  label: 'Shift Timing Schedule',
                  description: 'Configure Shift 1 & Shift 2 hours (Sun–Sat)',
                  icon: 'time-outline',
                  onPress: () => setShiftTimingStore(actionSheetStore),
                },
                {
                  key: 'coins',
                  label: 'Coin & Change Config',
                  description: 'Set coin roll & note minimum limits',
                  icon: 'cash-outline',
                  onPress: () => setCoinConfigStore(actionSheetStore),
                },
                {
                  key: 'delete',
                  label: 'Delete Store',
                  description: 'Permanently remove this store branch',
                  icon: 'trash-outline',
                  tone: 'danger',
                  onPress: () => setDeleteStoreTarget(actionSheetStore),
                },
              ]
            : []
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: { padding: spacing.md, paddingBottom: spacing.xxl },
  centerLoader: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  loaderText: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  headerBlock: { marginBottom: spacing.xs },
  topActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  headerTextWrap: { flex: 1 },
  headerTitle: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.textPrimary },
  subtitle: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 2 },
  addBtn: { paddingHorizontal: spacing.md },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryValue: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.textPrimary },
  summaryLabel: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 1 },
  summaryDivider: { width: 1, height: 26, backgroundColor: colors.border },
  storeCard: { marginBottom: spacing.sm, padding: spacing.md },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  storeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeInfo: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  storeName: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.textPrimary, flexShrink: 1 },
  codeBadge: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  codeBadgeText: { fontSize: 11, fontWeight: typography.weights.semibold, color: colors.textSecondary },
  addressText: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 4 },
  locationText: { fontSize: typography.sizes.xs, color: colors.textMuted, marginTop: 1 },
  phoneText: { fontSize: typography.sizes.xs, color: colors.textMuted, marginTop: 1 },
  cardTopRight: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  moreBtn: {
    width: 30,
    height: 30,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  footerBtnText: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold, color: colors.textSecondary },
  footerDivider: { width: 1, height: 18, backgroundColor: colors.border },
  codeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  codeInputWrap: { flex: 1 },
  genBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    marginBottom: 2,
  },
  genBtnText: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold, color: colors.primary },
  twoColRow: { flexDirection: 'row', gap: spacing.sm },
  colHalf: { flex: 1 },
  statusSwitchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    gap: spacing.md,
  },
  statusSwitchTextWrap: { flex: 1 },
  statusSwitchTitle: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.textPrimary },
  statusSwitchSub: { fontSize: typography.sizes.xs, fontWeight: typography.weights.regular, color: colors.textSecondary, marginTop: 2 },
  pressed: { opacity: 0.75 },
});
