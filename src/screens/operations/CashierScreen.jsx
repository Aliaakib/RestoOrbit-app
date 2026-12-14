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
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppInput } from '@/components/ui/AppInput';
import { ConfirmDialogModal } from '@/components/ui/ConfirmDialogModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { MobileModalSheet } from '@/components/ui/MobileModalSheet';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cashierService } from '@/services/api/cashierService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { getInitials } from '@/utils/formatters';

const STATUS_FILTERS = ['All', 'Active', 'Inactive'];
const EMAIL_REGEX = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

/**
 * Cashier Staff Directory mirroring resto-orbit-frontend CashierList.jsx.
 * Includes Add/Edit Cashier, Status Toggle, and Delete Cashier.
 */
export function CashierScreen() {
  const [cashiers, setCashiers] = useState([]);
  const [stats, setStats] = useState({ totalCashiers: 0, activeCashiers: 0, inactiveCashiers: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Add / Edit Cashier Modal
  const [cashierModalVisible, setCashierModalVisible] = useState(false);
  const [cashierToEdit, setCashierToEdit] = useState(null);
  const [savingCashier, setSavingCashier] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState({});

  // Action Modals
  const [statusCashier, setStatusCashier] = useState(null);
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const loadCashiers = useCallback(async (isPullRefresh = false) => {
    if (isPullRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await cashierService.getCashiers({ limit: 100 });
      const list = (res?.cashiers || []).filter(Boolean);
      setCashiers(list);
      if (res?.stats) {
        setStats(res.stats);
      } else {
        const active = list.filter((c) => c.isActive === 1 || c.status === 'active' || c.status === 'Active').length;
        setStats({ totalCashiers: list.length, activeCashiers: active, inactiveCashiers: list.length - active });
      }
    } catch (err) {
      Alert.alert('Load Error', err?.message || 'Unable to load cashiers.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCashiers();
  }, [loadCashiers]);

  const filteredCashiers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cashiers.filter((c) => {
      const isActive = c.isActive === 1 || c.status === 'active' || c.status === 'Active';
      if (statusFilter === 'Active' && !isActive) return false;
      if (statusFilter === 'Inactive' && isActive) return false;
      if (!q) return true;
      return (
        (c.name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.phone || c.phoneNumber || '').toLowerCase().includes(q) ||
        (c.terminalId || '').toLowerCase().includes(q) ||
        (c.storeName || '').toLowerCase().includes(q)
      );
    });
  }, [cashiers, searchQuery, statusFilter]);

  function openAddModal() {
    setCashierToEdit(null);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
      isActive: true,
    });
    setFormErrors({});
    setCashierModalVisible(true);
  }

  function openEditModal(cashier) {
    setCashierToEdit(cashier);
    const parts = String(cashier.name || '').trim().split(/\s+/);
    setFormData({
      firstName: cashier.firstName || parts[0] || '',
      lastName: cashier.lastName || parts.slice(1).join(' ') || '',
      email: cashier.email || '',
      phoneNumber: cashier.phoneNumber || cashier.phone || '',
      isActive: cashier.isActive === 1 || cashier.status === 'active' || cashier.status === 'Active',
    });
    setFormErrors({});
    setCashierModalVisible(true);
  }

  function validateCashierForm() {
    const errs = {};
    if (!formData.firstName.trim()) errs.firstName = 'First name is required';
    if (!formData.lastName.trim()) errs.lastName = 'Last name is required';
    if (formData.email.trim() && !EMAIL_REGEX.test(formData.email.trim())) {
      errs.email = 'Enter a valid email address';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSaveCashier() {
    if (!validateCashierForm()) return;
    setSavingCashier(true);
    try {
      const trimmedEmail = formData.email.trim().toLowerCase();
      const trimmedPhone = formData.phoneNumber.trim();
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: trimmedEmail || null,
        phone: trimmedPhone || null,
        phoneNumber: trimmedPhone || null,
        isActive: formData.isActive ? 1 : 0,
        status: formData.isActive ? 'active' : 'inactive',
      };
      if (cashierToEdit) {
        await cashierService.updateCashier(cashierToEdit.id, payload);
        Alert.alert('Success', 'Cashier updated successfully.');
      } else {
        await cashierService.createCashier(payload);
        Alert.alert('Success', 'Cashier added successfully.');
      }
      setCashierModalVisible(false);
      await loadCashiers(true);
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save cashier.');
    } finally {
      setSavingCashier(false);
    }
  }

  async function handleConfirmStatus() {
    if (!statusCashier) return;
    const isCurrentlyActive = statusCashier.isActive === 1 || statusCashier.status === 'active' || statusCashier.status === 'Active';
    setStatusSubmitting(true);
    try {
      await cashierService.changeCashierStatus(statusCashier.id, isCurrentlyActive ? 0 : 1);
      setStatusCashier(null);
      await loadCashiers(true);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to update cashier status.');
    } finally {
      setStatusSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleteSubmitting(true);
    try {
      await cashierService.deleteCashier(deleteTarget.id);
      setDeleteTarget(null);
      await loadCashiers(true);
    } catch (err) {
      Alert.alert('Delete Failed', err?.message || 'Unable to delete cashier.');
    } finally {
      setDeleteSubmitting(false);
    }
  }

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.topActionsRow}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>Cashier Directory</Text>
          <Text style={styles.subtitle}>Manage cashier staff & operational status</Text>
        </View>
        <AppButton label="+ Add Cashier" onPress={openAddModal} style={styles.addBtn} />
      </View>

      <AppCard style={styles.summaryStrip}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{stats.totalCashiers}</Text>
          <Text style={styles.summaryLabel}>Total</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.successAccent }]}>{stats.activeCashiers}</Text>
          <Text style={styles.summaryLabel}>Active</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.dangerAccent }]}>{stats.inactiveCashiers}</Text>
          <Text style={styles.summaryLabel}>Inactive</Text>
        </View>
      </AppCard>

      <SearchFilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search cashier name, email, phone..."
        filterOptions={STATUS_FILTERS}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />
    </View>
  );

  const renderCashierCard = ({ item }) => {
    const isActive = item.isActive === 1 || item.status === 'active' || item.status === 'Active';
    const fullName = item.name || `${item.firstName || ''} ${item.lastName || ''}`.trim();

    return (
      <AppCard style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(fullName)}</Text>
          </View>
          <View style={styles.mainInfo}>
            <Text style={styles.name}>{fullName}</Text>
            {item.email ? <Text style={styles.meta}>{item.email}</Text> : null}
            {item.phone || item.phoneNumber ? (
              <Text style={styles.meta}>{item.phone || item.phoneNumber}</Text>
            ) : null}
            {!item.email && !(item.phone || item.phoneNumber) && item.terminalId ? (
              <Text style={styles.meta}>{item.terminalId}</Text>
            ) : null}
          </View>
          <StatusBadge label={isActive ? 'Active' : 'Inactive'} tone={isActive ? 'success' : 'danger'} />
        </View>

        <View style={styles.actionsBar}>
          <Pressable
            onPress={() => openEditModal(item)}
            style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
          >
            <Ionicons name="create-outline" size={16} color={colors.primary} />
            <Text style={[styles.actionText, { color: colors.primary }]}>Edit</Text>
          </Pressable>

          <Pressable
            onPress={() => setStatusCashier(item)}
            style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
          >
            <Ionicons
              name={isActive ? 'close-circle-outline' : 'checkmark-circle-outline'}
              size={16}
              color={isActive ? colors.warning : colors.success}
            />
            <Text style={[styles.actionText, { color: isActive ? colors.warning : colors.success }]}>
              {isActive ? 'Deactivate' : 'Activate'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setDeleteTarget(item)}
            style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
          >
            <Ionicons name="trash-outline" size={16} color={colors.danger} />
            <Text style={[styles.actionText, { color: colors.danger }]}>Delete</Text>
          </Pressable>
        </View>
      </AppCard>
    );
  };

  return (
    <ScreenContainer edges={['left', 'right']}>
      {loading && cashiers.length === 0 ? (
        <View style={styles.centerLoader}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loaderText}>Loading cashiers...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredCashiers}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderCashierCard}
          ListHeaderComponent={renderHeader}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadCashiers(true)}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="card-outline"
              title="No cashiers found"
              subtitle="Add a cashier or adjust your search and status filters."
            />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* 1. Add / Edit Cashier Modal */}
      <MobileModalSheet
        visible={cashierModalVisible}
        onClose={() => setCashierModalVisible(false)}
        title={cashierToEdit ? 'Edit Cashier' : 'Add New Cashier'}
        subtitle={
          cashierToEdit
            ? 'Update cashier profile details and operational status'
            : 'Register a new cashier profile for shift & register tracking'
        }
        primaryLabel={cashierToEdit ? 'Update Cashier' : 'Create Cashier'}
        onPrimaryPress={handleSaveCashier}
        loading={savingCashier}
      >
        <View style={styles.twoColRow}>
          <View style={styles.colHalf}>
            <AppInput
              label="First Name *"
              value={formData.firstName}
              onChangeText={(val) => setFormData((p) => ({ ...p, firstName: val }))}
              placeholder="e.g. Maya"
              error={formErrors.firstName}
              autoCapitalize="words"
            />
          </View>
          <View style={styles.colHalf}>
            <AppInput
              label="Last Name *"
              value={formData.lastName}
              onChangeText={(val) => setFormData((p) => ({ ...p, lastName: val }))}
              placeholder="e.g. Patel"
              error={formErrors.lastName}
              autoCapitalize="words"
            />
          </View>
        </View>

        <AppInput
          label="Email Address (Optional)"
          value={formData.email}
          onChangeText={(val) => setFormData((p) => ({ ...p, email: val }))}
          placeholder="maya.p@restoorbit.com"
          keyboardType="email-address"
          autoCapitalize="none"
          error={formErrors.email}
        />

        <AppInput
          label="Phone Number (Optional)"
          value={formData.phoneNumber}
          onChangeText={(val) => setFormData((p) => ({ ...p, phoneNumber: val }))}
          placeholder="+1 (555) 123-4567"
          keyboardType="phone-pad"
        />

        <View style={styles.statusSwitchCard}>
          <View style={styles.statusSwitchTextWrap}>
            <Text style={styles.statusSwitchTitle}>Cashier Status</Text>
            <Text style={styles.statusSwitchSub}>
              {formData.isActive
                ? 'Cashier is active and selectable on shift registers'
                : 'Cashier is inactive and hidden from active shift selection'}
            </Text>
          </View>
          <Switch
            value={formData.isActive}
            onValueChange={(val) => setFormData((p) => ({ ...p, isActive: val }))}
            trackColor={{ false: colors.border, true: colors.success }}
            thumbColor={colors.textInverse}
          />
        </View>
      </MobileModalSheet>

      {/* 2. Change Cashier Status Dialog */}
      <ConfirmDialogModal
        visible={Boolean(statusCashier)}
        onClose={() => setStatusCashier(null)}
        onConfirm={handleConfirmStatus}
        loading={statusSubmitting}
        tone={
          statusCashier?.isActive === 1 || statusCashier?.status === 'active' || statusCashier?.status === 'Active'
            ? 'warning'
            : 'success'
        }
        icon={
          statusCashier?.isActive === 1 || statusCashier?.status === 'active' || statusCashier?.status === 'Active'
            ? 'ban-outline'
            : 'checkmark-circle-outline'
        }
        title={
          statusCashier?.isActive === 1 || statusCashier?.status === 'active' || statusCashier?.status === 'Active'
            ? 'Deactivate Cashier?'
            : 'Activate Cashier?'
        }
        message={
          statusCashier
            ? `Are you sure you want to ${
                statusCashier.isActive === 1 || statusCashier.status === 'active' || statusCashier.status === 'Active'
                  ? 'deactivate'
                  : 'activate'
              } "${statusCashier.name || `${statusCashier.firstName} ${statusCashier.lastName}`}"?`
            : ''
        }
        confirmLabel={
          statusCashier?.isActive === 1 || statusCashier?.status === 'active' || statusCashier?.status === 'Active'
            ? 'Deactivate'
            : 'Activate'
        }
      />

      {/* 3. Delete Cashier Dialog */}
      <ConfirmDialogModal
        visible={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleteSubmitting}
        tone="danger"
        icon="trash-outline"
        title="Delete Cashier?"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name || `${deleteTarget.firstName} ${deleteTarget.lastName}`}"?`
            : ''
        }
        confirmLabel="Delete Cashier"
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
  card: { marginBottom: spacing.sm, padding: spacing.md },
  topRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.primary },
  mainInfo: { flex: 1 },
  name: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.textPrimary },
  meta: { fontSize: typography.sizes.xs, fontWeight: typography.weights.regular, color: colors.textSecondary, marginTop: 2 },
  actionsBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionText: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold, color: colors.textSecondary },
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
