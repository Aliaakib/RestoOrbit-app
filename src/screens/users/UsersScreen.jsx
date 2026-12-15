import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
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
import { getRoleTone } from '@/config/modules';
import { useAuth } from '@/hooks/useAuth';
import { userService } from '@/services/api/userService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { getInitials } from '@/utils/formatters';

const STATUS_FILTERS = ['All', 'Active', 'Inactive'];
const EMAIL_REGEX = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

/**
 * Staff & User Role Management screen mirroring resto-orbit-frontend UserList.jsx.
 * Includes Add/Edit User (multi-store), Status Toggle, Module Permissions,
 * Reset Password, Send Reset Link, and Delete User.
 */
export function UsersScreen() {
  const { user: currentUser, refreshSession } = useAuth();
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ totalUsers: 0, activeUsers: 0, inactiveUsers: 0 });
  const [roleOptions, setRoleOptions] = useState([]);
  const [storeOptions, setStoreOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('all');

  // Add / Edit User Modal state
  const [userModalVisible, setUserModalVisible] = useState(false);
  const [userToEdit, setUserToEdit] = useState(null);
  const [savingUser, setSavingUser] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    userRole: 'staff',
    storeIds: [],
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState({});

  // Action Modals state
  const [statusUser, setStatusUser] = useState(null);
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  const [permissionUser, setPermissionUser] = useState(null);

  const [resetPwdUser, setResetPwdUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSubmitting, setPwdSubmitting] = useState(false);

  const [resetLinkUser, setResetLinkUser] = useState(null);
  const [resetLinkSubmitting, setResetLinkSubmitting] = useState(false);

  const [deleteUserTarget, setDeleteUserTarget] = useState(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const [actionSheetUser, setActionSheetUser] = useState(null);

  const loadMeta = useCallback(async () => {
    const [roles, stores] = await Promise.all([
      userService.getRolesMeta(),
      userService.getStoresMeta(),
    ]);
    setRoleOptions(roles || []);
    setStoreOptions(stores || []);
  }, []);

  const loadUsers = useCallback(async (isPullRefresh = false) => {
    if (isPullRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await userService.getUsers({ limit: 100 });
      const list = (res?.users || []).filter(Boolean);
      setUsers(list);
      if (res?.stats) {
        setStats(res.stats);
      } else {
        const active = list.filter((u) => u.isActive === 1 || u.status === 'active').length;
        setStats({ totalUsers: list.length, activeUsers: active, inactiveUsers: list.length - active });
      }
    } catch (err) {
      Alert.alert('Load Error', err?.message || 'Unable to load users.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMeta();
    loadUsers();
  }, [loadMeta, loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const isActive = u.isActive === 1 || u.status === 'active' || u.status === 'Active';
      if (statusFilter === 'Active' && !isActive) return false;
      if (statusFilter === 'Inactive' && isActive) return false;
      if (roleFilter !== 'all' && String(u.role || '').toLowerCase() !== roleFilter) return false;
      if (!q) return true;
      const storeText = Array.isArray(u.assignedStores) && u.assignedStores.length > 0
        ? u.assignedStores.map((s) => `${s.name || ''} ${s.code || ''}`).join(' ').toLowerCase()
        : (u.assignedStoreDisplay || u.storeName || '').toLowerCase();
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.roleLabel || u.role || '').toLowerCase().includes(q) ||
        storeText.includes(q)
      );
    });
  }, [users, searchQuery, statusFilter, roleFilter]);

  function openAddModal() {
    setUserToEdit(null);
    const defaultStoreIds = storeOptions.length > 0 ? [storeOptions[0].id] : [];
    const defaultRole = roleOptions.length > 0 ? roleOptions[roleOptions.length - 1].value : 'staff';
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      userRole: defaultRole,
      storeIds: defaultStoreIds,
      isActive: true,
    });
    setFormErrors({});
    setUserModalVisible(true);
  }

  function openEditModal(user) {
    setUserToEdit(user);
    let targetStoreIds = [];
    if (Array.isArray(user.assignedStoreIds) && user.assignedStoreIds.length > 0) {
      targetStoreIds = user.assignedStoreIds;
    } else if (Array.isArray(user.assignedStores) && user.assignedStores.length > 0) {
      targetStoreIds = user.assignedStores.map((s) => s.id).filter(Boolean);
    } else if (user.assignedStore?.id) {
      targetStoreIds = [user.assignedStore.id];
    }

    const normalizedRole = String(user.role || 'staff').toLowerCase().replace(/[\s-]+/g, '_');
    setFormData({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      phone: user.phone || user.phoneNumber || '',
      userRole: normalizedRole,
      storeIds: targetStoreIds,
      isActive: user.isActive === 1 || user.status === 'active' || user.status === 'Active',
    });
    setFormErrors({});
    setUserModalVisible(true);
  }

  function toggleStoreId(storeId) {
    setFormData((prev) => {
      const exists = prev.storeIds.includes(storeId);
      return {
        ...prev,
        storeIds: exists ? prev.storeIds.filter((id) => id !== storeId) : [...prev.storeIds, storeId],
      };
    });
  }

  function validateUserForm() {
    const errs = {};
    if (!formData.firstName.trim()) errs.firstName = 'First name is required';
    if (!formData.lastName.trim()) errs.lastName = 'Last name is required';
    if (!formData.email.trim()) {
      errs.email = 'Email address is required';
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
      errs.email = 'Enter a valid email address';
    }
    if (!formData.phone.trim()) errs.phone = 'Phone number is required';
    if (!formData.userRole) errs.userRole = 'Please select a user role';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSaveUser() {
    if (!validateUserForm()) return;
    setSavingUser(true);
    try {
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        userRole: formData.userRole,
        role: formData.userRole,
        storeIds: formData.storeIds,
        assignedStoreIds: formData.storeIds,
        storeId: formData.storeIds[0] || null,
        isActive: formData.isActive ? 1 : 0,
      };
      if (userToEdit) {
        const res = await userService.updateUser(userToEdit.id, payload);
        Alert.alert('Success', res?.message || 'User updated successfully.');
      } else {
        const res = await userService.createUser(payload);
        const tempPwd = res?.data?.temporaryPassword || res?.temporaryPassword;
        Alert.alert(
          'User Created',
          tempPwd ? `Initial password: ${tempPwd}` : res?.message || 'User created successfully.'
        );
      }
      setUserModalVisible(false);
      await loadUsers(true);
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save user.');
    } finally {
      setSavingUser(false);
    }
  }

  async function handleConfirmStatus() {
    if (!statusUser) return;
    const isCurrentlyActive = statusUser.isActive === 1 || statusUser.status === 'active';
    setStatusSubmitting(true);
    try {
      await userService.changeUserStatus(statusUser.id, isCurrentlyActive ? 0 : 1);
      setStatusUser(null);
      await loadUsers(true);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to update user status.');
    } finally {
      setStatusSubmitting(false);
    }
  }

  const loadUserPerms = useCallback(async () => {
    if (!permissionUser) return { modules: [] };
    return await userService.getUserPermissions(permissionUser.id);
  }, [permissionUser]);

  async function handleSavePermissions(moduleKeys) {
    if (!permissionUser) return;
    await userService.updateUserPermissions(permissionUser.id, moduleKeys);
    if (currentUser?.id && String(permissionUser.id) === String(currentUser.id)) {
      await refreshSession();
    }
    await loadUsers(true);
  }

  async function handleConfirmResetPassword() {
    if (!resetPwdUser) return;
    if (!newPassword || newPassword.length < 6) {
      setPwdError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Confirm password does not match.');
      return;
    }
    setPwdSubmitting(true);
    setPwdError('');
    try {
      const res = await userService.resetPassword(resetPwdUser.id, {
        newPassword,
        confirmPassword,
      });
      setResetPwdUser(null);
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Password Updated', res?.message || 'Password updated successfully.');
      await loadUsers(true);
    } catch (err) {
      setPwdError(err?.message || 'Failed to reset password.');
    } finally {
      setPwdSubmitting(false);
    }
  }

  async function handleConfirmSendResetLink() {
    if (!resetLinkUser) return;
    setResetLinkSubmitting(true);
    try {
      const res = await userService.sendResetLink(resetLinkUser.email);
      setResetLinkUser(null);
      Alert.alert('Link Sent', res?.message || `Password reset link sent to ${resetLinkUser.email}.`);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to send password reset link.');
    } finally {
      setResetLinkSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteUserTarget) return;
    setDeleteSubmitting(true);
    try {
      await userService.deleteUser(deleteUserTarget.id);
      setDeleteUserTarget(null);
      await loadUsers(true);
    } catch (err) {
      Alert.alert('Delete Failed', err?.message || 'Unable to delete user.');
    } finally {
      setDeleteSubmitting(false);
    }
  }

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.topActionsRow}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>Team & Access</Text>
          <Text style={styles.subtitle}>Manage staff roles, stores & permissions</Text>
        </View>
        <AppButton label="+ Add User" onPress={openAddModal} style={styles.addBtn} />
      </View>

      {/* Compact Unified Summary Strip */}
      <AppCard style={styles.summaryStrip}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{stats.totalUsers}</Text>
          <Text style={styles.summaryLabel}>Total</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.successAccent }]}>{stats.activeUsers}</Text>
          <Text style={styles.summaryLabel}>Active</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: colors.dangerAccent }]}>{stats.inactiveUsers}</Text>
          <Text style={styles.summaryLabel}>Inactive</Text>
        </View>
      </AppCard>

      <SearchFilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search name, email, phone, or store..."
        filterOptions={STATUS_FILTERS}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />

      {/* Horizontal Role Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.roleFilterRow}
      >
        <Pressable
          onPress={() => setRoleFilter('all')}
          style={[styles.filterChip, roleFilter === 'all' && styles.filterChipActive]}
        >
          <Text style={[styles.filterChipText, roleFilter === 'all' && styles.filterChipTextActive]}>
            All Roles
          </Text>
        </Pressable>
        {roleOptions.map((r) => {
          const active = roleFilter === r.value;
          return (
            <Pressable
              key={r.value}
              onPress={() => setRoleFilter(r.value)}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                {r.badgeLabel || r.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderUserCard = ({ item }) => {
    if (!item) return null;
    const isActive = item.isActive === 1 || item.status === 'active' || item.status === 'Active';
    const stores = Array.isArray(item.assignedStores) && item.assignedStores.length > 0
      ? item.assignedStores
      : item.assignedStore
        ? [item.assignedStore]
        : [];
    const roleDisplay = item.roleBadgeLabel || item.roleLabel || item.role;

    return (
      <AppCard style={styles.userCard}>
        <View style={styles.userTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
          </View>
          <View style={styles.userMain}>
            <View style={styles.nameRow}>
              <Text style={styles.userName} numberOfLines={1}>{item.name}</Text>
              <StatusBadge label={isActive ? 'Active' : 'Inactive'} tone={isActive ? 'success' : 'danger'} />
            </View>
            <Text style={styles.userEmail} numberOfLines={1}>{item.email}</Text>
            {item.phoneDisplay && item.phoneDisplay !== '—' ? (
              <Text style={styles.userPhone}>{item.phoneDisplay}</Text>
            ) : null}
          </View>
          <Pressable
            accessibilityLabel="User Actions"
            onPress={() => setActionSheetUser(item)}
            hitSlop={8}
            style={({ pressed }) => [styles.moreBtn, pressed && styles.pressed]}
          >
            <Ionicons name="ellipsis-vertical" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.metaRow}>
          <StatusBadge label={roleDisplay} tone={getRoleTone(item.role)} />
          {item.modulesMeta ? (
            <View style={styles.modulesPill}>
              <Ionicons name="shield-checkmark-outline" size={12} color={colors.textSecondary} />
              <Text style={styles.modulesPillText}>{item.modulesMeta.accessGrantedText}</Text>
            </View>
          ) : null}
        </View>

        {/* Assigned Stores */}
        <View style={styles.storesSection}>
          <Ionicons name="storefront-outline" size={14} color={colors.textSecondary} />
          {stores.length > 0 ? (
            <View style={styles.storeChipsWrap}>
              {stores.map((s) => (
                <View key={s.id || s.name} style={styles.storeChip}>
                  <Text style={styles.storeChipText}>
                    {s.code ? `${s.name} (${s.code})` : s.name}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.unassignedText}>{item.assignedStoreDisplay || 'All Branches / Unassigned'}</Text>
          )}
        </View>

        {/* Clean 2-Button Footer: Quick Edit + More Actions */}
        <View style={styles.cardFooter}>
          <Pressable
            onPress={() => openEditModal(item)}
            style={({ pressed }) => [styles.footerBtn, pressed && styles.pressed]}
          >
            <Ionicons name="create-outline" size={15} color={colors.primary} />
            <Text style={[styles.footerBtnText, { color: colors.primary }]}>Edit User</Text>
          </Pressable>
          <View style={styles.footerDivider} />
          <Pressable
            onPress={() => setActionSheetUser(item)}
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
      {loading && users.length === 0 ? (
        <View style={styles.centerLoader}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loaderText}>Loading users...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderUserCard}
          ListHeaderComponent={renderHeader}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadUsers(true)}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="people-outline"
              title="No users found"
              subtitle="Try adjusting your search or role/status filters."
            />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* 1. Add / Edit User Modal */}
      <MobileModalSheet
        visible={userModalVisible}
        onClose={() => setUserModalVisible(false)}
        title={userToEdit ? 'Edit User' : 'Add New User'}
        subtitle={
          userToEdit
            ? 'Update user account credentials, assigned role, and store permissions'
            : 'Create a new user account with role-based access and store allocation'
        }
        primaryLabel={userToEdit ? 'Update User' : 'Create User'}
        onPrimaryPress={handleSaveUser}
        loading={savingUser}
      >
        <View style={styles.twoColRow}>
          <View style={styles.colHalf}>
            <AppInput
              label="First Name *"
              value={formData.firstName}
              onChangeText={(val) => setFormData((p) => ({ ...p, firstName: val }))}
              placeholder="e.g. Brian"
              error={formErrors.firstName}
              autoCapitalize="words"
            />
          </View>
          <View style={styles.colHalf}>
            <AppInput
              label="Last Name *"
              value={formData.lastName}
              onChangeText={(val) => setFormData((p) => ({ ...p, lastName: val }))}
              placeholder="e.g. O'Connor"
              error={formErrors.lastName}
              autoCapitalize="words"
            />
          </View>
        </View>

        <AppInput
          label="Email Address *"
          value={formData.email}
          onChangeText={(val) => setFormData((p) => ({ ...p, email: val }))}
          placeholder="brian.oc@restroorbit.com"
          keyboardType="email-address"
          autoCapitalize="none"
          error={formErrors.email}
        />

        <AppInput
          label="Phone Number *"
          value={formData.phone}
          onChangeText={(val) => setFormData((p) => ({ ...p, phone: val }))}
          placeholder="+1 (555) 123-4560"
          keyboardType="phone-pad"
          error={formErrors.phone}
        />

        <View>
          <Text style={styles.fieldLabel}>User Role *</Text>
          <View style={styles.pillsWrap}>
            {roleOptions.map((roleOpt) => {
              const selected = formData.userRole === roleOpt.value;
              return (
                <Pressable
                  key={roleOpt.value}
                  onPress={() => setFormData((p) => ({ ...p, userRole: roleOpt.value }))}
                  style={[styles.selectPill, selected && styles.selectPillActive]}
                >
                  <Text style={[styles.selectPillText, selected && styles.selectPillTextActive]}>
                    {roleOpt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {formErrors.userRole ? <Text style={styles.fieldError}>{formErrors.userRole}</Text> : null}
        </View>

        <View>
          <Text style={styles.fieldLabel}>Assigned Store(s)</Text>
          <View style={styles.pillsWrap}>
            {storeOptions.map((storeOpt) => {
              const selected = formData.storeIds.includes(storeOpt.id);
              return (
                <Pressable
                  key={storeOpt.id}
                  onPress={() => toggleStoreId(storeOpt.id)}
                  style={[styles.selectPill, selected && styles.selectPillActive]}
                >
                  <Ionicons
                    name={selected ? 'checkbox' : 'square-outline'}
                    size={15}
                    color={selected ? colors.textInverse : colors.textSecondary}
                  />
                  <Text style={[styles.selectPillText, selected && styles.selectPillTextActive]}>
                    {storeOpt.displayName || storeOpt.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.statusSwitchCard}>
          <View style={styles.statusSwitchTextWrap}>
            <Text style={styles.statusSwitchTitle}>User Status</Text>
            <Text style={styles.statusSwitchSub}>
              {formData.isActive
                ? 'Active login and immediate access to assigned stores'
                : 'Deactivated account cannot log into the system'}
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

      {/* 2. Change User Status Dialog */}
      <ConfirmDialogModal
        visible={Boolean(statusUser)}
        onClose={() => setStatusUser(null)}
        onConfirm={handleConfirmStatus}
        loading={statusSubmitting}
        tone={statusUser?.isActive === 1 || statusUser?.status === 'active' ? 'warning' : 'success'}
        icon={statusUser?.isActive === 1 || statusUser?.status === 'active' ? 'ban-outline' : 'checkmark-circle-outline'}
        title={
          statusUser?.isActive === 1 || statusUser?.status === 'active'
            ? 'Deactivate User?'
            : 'Activate User?'
        }
        message={
          statusUser
            ? `Are you sure you want to ${
                statusUser.isActive === 1 || statusUser.status === 'active' ? 'deactivate' : 'activate'
              } "${statusUser.name}"?`
            : ''
        }
        confirmLabel={
          statusUser?.isActive === 1 || statusUser?.status === 'active' ? 'Deactivate' : 'Activate'
        }
      />

      {/* 3. User Module Permissions Modal */}
      <ModulePermissionsModal
        visible={Boolean(permissionUser)}
        onClose={() => setPermissionUser(null)}
        title="User Module Permissions"
        subtitle={permissionUser ? `${permissionUser.name} · ${permissionUser.roleLabel || permissionUser.role}` : ''}
        loadModules={loadUserPerms}
        onSaveModules={handleSavePermissions}
      />

      {/* 4. Reset Password Modal */}
      <MobileModalSheet
        visible={Boolean(resetPwdUser)}
        onClose={() => setResetPwdUser(null)}
        title="Reset User Password"
        subtitle={resetPwdUser ? `${resetPwdUser.name} (${resetPwdUser.email})` : ''}
        primaryLabel="Update Password"
        onPrimaryPress={handleConfirmResetPassword}
        loading={pwdSubmitting}
      >
        {resetPwdUser?.password ? (
          <View style={styles.currentPwdBox}>
            <Text style={styles.currentPwdLabel}>Current Password</Text>
            <Text style={styles.currentPwdValue}>{resetPwdUser.password}</Text>
          </View>
        ) : null}

        {pwdError ? (
          <View style={styles.errorBox}>
            <Text style={styles.fieldError}>{pwdError}</Text>
          </View>
        ) : null}

        <AppInput
          label="New Password *"
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="Minimum 6 characters"
          secureTextEntry
        />

        <AppInput
          label="Confirm Password *"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Re-enter new password"
          secureTextEntry
        />
      </MobileModalSheet>

      {/* 5. Send Password Reset Link Dialog */}
      <ConfirmDialogModal
        visible={Boolean(resetLinkUser)}
        onClose={() => setResetLinkUser(null)}
        onConfirm={handleConfirmSendResetLink}
        loading={resetLinkSubmitting}
        tone="primary"
        icon="mail-outline"
        title="Send Password Reset Link?"
        message={
          resetLinkUser
            ? `Send a password reset email to ${resetLinkUser.email}?`
            : ''
        }
        confirmLabel="Send Link"
      />

      {/* 6. Delete User Dialog */}
      <ConfirmDialogModal
        visible={Boolean(deleteUserTarget)}
        onClose={() => setDeleteUserTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleteSubmitting}
        tone="danger"
        icon="trash-outline"
        title="Delete User?"
        message={
          deleteUserTarget
            ? `Are you sure you want to delete "${deleteUserTarget.name}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete User"
      />

      {/* User Actions Bottom Sheet */}
      <ActionMenuSheet
        visible={Boolean(actionSheetUser)}
        onClose={() => setActionSheetUser(null)}
        title={actionSheetUser?.name || ''}
        subtitle={actionSheetUser?.email || ''}
        actions={
          actionSheetUser
            ? [
                {
                  key: 'edit',
                  label: 'Edit User Details',
                  description: 'Update name, role, and assigned stores',
                  icon: 'create-outline',
                  onPress: () => openEditModal(actionSheetUser),
                },
                {
                  key: 'status',
                  label:
                    actionSheetUser.isActive === 1 || actionSheetUser.status === 'active'
                      ? 'Deactivate User'
                      : 'Activate User',
                  description:
                    actionSheetUser.isActive === 1 || actionSheetUser.status === 'active'
                      ? 'Suspend login access'
                      : 'Restore login access',
                  icon:
                    actionSheetUser.isActive === 1 || actionSheetUser.status === 'active'
                      ? 'ban-outline'
                      : 'checkmark-circle-outline',
                  tone:
                    actionSheetUser.isActive === 1 || actionSheetUser.status === 'active'
                      ? 'warning'
                      : 'success',
                  onPress: () => setStatusUser(actionSheetUser),
                },
                {
                  key: 'modules',
                  label: 'Module Permissions',
                  description: actionSheetUser.modulesMeta?.accessGrantedText || 'Configure module access',
                  icon: 'shield-checkmark-outline',
                  color: colors.info,
                  onPress: () => setPermissionUser(actionSheetUser),
                },
                {
                  key: 'password',
                  label: 'Reset Password',
                  description: 'Set a new password manually',
                  icon: 'key-outline',
                  onPress: () => {
                    setResetPwdUser(actionSheetUser);
                    setNewPassword('');
                    setConfirmPassword('');
                    setPwdError('');
                    setShowPwd(false);
                  },
                },
                {
                  key: 'link',
                  label: 'Send Password Reset Link',
                  description: `Email reset instructions to ${actionSheetUser.email}`,
                  icon: 'mail-outline',
                  onPress: () => setResetLinkUser(actionSheetUser),
                },
                {
                  key: 'delete',
                  label: 'Delete User',
                  description: 'Permanently remove user account',
                  icon: 'trash-outline',
                  tone: 'danger',
                  onPress: () => setDeleteUserTarget(actionSheetUser),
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
  roleFilterRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingBottom: spacing.sm,
  },
  filterChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold, color: colors.textSecondary },
  filterChipTextActive: { color: colors.textInverse },
  userCard: { marginBottom: spacing.sm, padding: spacing.md },
  userTop: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  avatarText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold, color: colors.primary },
  userMain: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  userName: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.textPrimary, flexShrink: 1 },
  userEmail: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 2 },
  userPhone: { fontSize: typography.sizes.xs, color: colors.textMuted, marginTop: 1 },
  moreBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  modulesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modulesPillText: { fontSize: 11, fontWeight: typography.weights.semibold, color: colors.textSecondary },
  storesSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  storeChipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 },
  storeChip: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  storeChipText: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold, color: colors.textPrimary },
  unassignedText: { fontSize: typography.sizes.xs, color: colors.textMuted },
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
  twoColRow: { flexDirection: 'row', gap: spacing.sm },
  colHalf: { flex: 1 },
  fieldLabel: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold, color: colors.textPrimary, marginBottom: spacing.xs },
  fieldError: { fontSize: typography.sizes.xs, fontWeight: typography.weights.regular, color: colors.danger, marginTop: 4 },
  pillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  selectPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  selectPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  selectPillText: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold, color: colors.textSecondary },
  selectPillTextActive: { color: colors.textInverse },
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
  currentPwdBox: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  currentPwdLabel: { fontSize: typography.sizes.xs, fontWeight: typography.weights.regular, color: colors.textSecondary },
  currentPwdValue: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.textPrimary, marginTop: 2 },
  errorBox: {
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.dangerSoft,
  },
  pressed: { opacity: 0.75 },
});
