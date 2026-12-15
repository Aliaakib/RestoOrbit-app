import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BrandLogo } from '@/components/common/BrandLogo';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppInput } from '@/components/ui/AppInput';
import { MobileModalSheet } from '@/components/ui/MobileModalSheet';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OPERATIONAL_MODULES } from '@/config/modules';
import { useAuth } from '@/hooks/useAuth';
import { getReadableErrorMessage } from '@/services/api/apiError';
import { organizationService } from '@/services/api/organizationService';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

/**
 * Live Organization Profile, Branches & Granted Modules view
 * mirroring resto-orbit-frontend AboutView.jsx & AboutOrganizationDetails.jsx.
 */
export function AboutOrganizationScreen() {
  const { isAdmin, organization: ctxOrg, updateOrganizationState } = useAuth();
  const [org, setOrg] = useState(ctxOrg || null);
  const [orgStores, setOrgStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    organizationName: '',
    legalBusinessName: '',
    phoneNumber: '',
    email: '',
    currency: 'USD',
    timezone: 'UTC',
  });

  const loadOrganization = useCallback(async (isPullRefresh = false) => {
    if (isPullRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [orgRes, storesRes] = await Promise.all([
        organizationService.getMyOrganization(),
        organizationService.getMyOrganizationStores().catch(() => []),
      ]);
      if (orgRes) {
        setOrg(orgRes);
        await updateOrganizationState(orgRes);
      }
      if (Array.isArray(storesRes)) {
        setOrgStores(storesRes);
      }
    } catch (err) {
      Alert.alert('Load Error', getReadableErrorMessage(err, 'Unable to load organization details.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [updateOrganizationState]);

  useEffect(() => {
    let active = true;
    Promise.all([
      organizationService.getMyOrganization(),
      organizationService.getMyOrganizationStores().catch(() => []),
    ])
      .then(async ([orgRes, storesRes]) => {
        if (!active) return;
        if (orgRes) {
          setOrg(orgRes);
          await updateOrganizationState(orgRes);
        }
        if (Array.isArray(storesRes)) {
          setOrgStores(storesRes);
        }
      })
      .catch((err) => {
        if (active) {
          Alert.alert(
            'Load Error',
            getReadableErrorMessage(err, 'Unable to load organization details.')
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [updateOrganizationState]);

  const openEditModal = () => {
    setForm({
      organizationName: org?.organizationName || org?.name || '',
      legalBusinessName: org?.legalBusinessName || org?.legalName || '',
      phoneNumber: org?.phoneNumber || org?.phone || '',
      email: org?.email || '',
      currency: org?.currency || 'USD',
      timezone: org?.timezone || 'UTC',
    });
    setEditOpen(true);
  };

  const handleSaveOrg = async () => {
    if (!form.organizationName.trim() || !form.legalBusinessName.trim()) {
      Alert.alert('Validation', 'Organization name and legal business name are required.');
      return;
    }

    setSaving(true);
    try {
      const updated = await organizationService.updateMyOrganization({
        name: form.organizationName.trim(),
        organizationName: form.organizationName.trim(),
        legalName: form.legalBusinessName.trim(),
        legalBusinessName: form.legalBusinessName.trim(),
        phone: form.phoneNumber.trim() || null,
        phoneNumber: form.phoneNumber.trim() || null,
        email: form.email.trim() || null,
        currency: form.currency.trim() || 'USD',
        timezone: form.timezone.trim() || 'UTC',
      });
      if (updated) {
        setOrg(updated);
        await updateOrganizationState(updated);
      }
      setEditOpen(false);
      Alert.alert('Saved', 'Organization details updated successfully.');
    } catch (err) {
      Alert.alert('Update Failed', getReadableErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const grantedModules = useMemo(() => {
    const permKeys = org?.store?.permissions || [];
    return OPERATIONAL_MODULES.filter((mod) => permKeys.includes(mod.key));
  }, [org?.store?.permissions]);

  if (loading && !org) {
    return (
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading organization profile...</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      scrollable
      edges={['left', 'right', 'bottom']}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadOrganization(true)}
          tintColor={colors.primary}
        />
      }
    >
      <AppCard style={styles.brandCard}>
        <BrandLogo variant="horizontal" width={190} height={46} />
        <Text style={styles.orgName}>{org?.organizationName || org?.name || 'Organization'}</Text>
        <Text style={styles.legalName}>
          {org?.legalBusinessName || org?.legalName || '—'}
        </Text>
        <View style={styles.badgeRow}>
          <StatusBadge
            label={org?.status || (org?.isActive === 0 ? 'Inactive' : 'Active')}
            tone={org?.isActive === 0 ? 'danger' : 'success'}
          />
          {!isAdmin ? (
            <StatusBadge label="Verified Organization" tone="primary" />
          ) : null}
        </View>
        {isAdmin ? (
          <AppButton
            label="Edit Organization Details"
            variant="secondary"
            onPress={openEditModal}
            style={styles.editBtn}
            icon={<Ionicons name="create-outline" size={16} color={colors.primary} />}
          />
        ) : null}
      </AppCard>

      <AppCard style={styles.card}>
        <Text style={styles.sectionTitle}>Organization Profile</Text>
        <DetailRow label="Phone" value={org?.phoneNumber || org?.phone || '—'} />
        <DetailRow label="Email" value={org?.email || '—'} />
        <DetailRow label="Currency" value={org?.currency || 'USD'} />
        <DetailRow label="Timezone" value={org?.timezone || 'UTC'} />
        <DetailRow label="Created" value={org?.createdAt || '—'} />
        <DetailRow
          label="Headquarters"
          value={org?.store ? `${org.store.name} (#${org.store.code})` : '—'}
        />
      </AppCard>

      {org?.admin ? (
        <AppCard style={styles.card}>
          <Text style={styles.sectionTitle}>Primary Administrator</Text>
          <DetailRow
            label="Name"
            value={org.admin.name || `${org.admin.firstName || ''} ${org.admin.lastName || ''}`.trim() || '—'}
          />
          <DetailRow label="Email" value={org.admin.email || '—'} />
          <DetailRow label="Phone" value={org.admin.phoneNumber || org.admin.phone || '—'} />
        </AppCard>
      ) : null}

      <AppCard style={styles.card}>
        <Text style={styles.sectionTitle}>Granted Store Modules ({grantedModules.length})</Text>
        {grantedModules.length > 0 ? (
          <View style={styles.chipsWrap}>
            {grantedModules.map((mod) => (
              <StatusBadge key={mod.key} label={mod.title} tone="primary" />
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>No modules assigned to primary store.</Text>
        )}
      </AppCard>

      {orgStores.length > 0 ? (
        <AppCard style={styles.card}>
          <Text style={styles.sectionTitle}>Organization Branches ({orgStores.length})</Text>
          {orgStores.map((st) => (
            <View key={st.id} style={styles.branchRow}>
              <View style={styles.branchInfo}>
                <Text style={styles.branchName}>
                  {st.name} ({st.formattedCode || `#${st.code}`})
                </Text>
                <Text style={styles.branchAddr} numberOfLines={1}>
                  {[st.address, st.city, st.state, st.country].filter(Boolean).join(', ') || '—'}
                </Text>
              </View>
              <StatusBadge
                label={st.statusLabel || (st.isActive === 1 ? 'Active' : 'Inactive')}
                tone={st.isActive === 1 ? 'success' : 'danger'}
              />
            </View>
          ))}
        </AppCard>
      ) : null}

      <MobileModalSheet
        visible={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Organization"
        subtitle="Update company profile and localization preferences"
        primaryLabel="Save Changes"
        onPrimaryPress={handleSaveOrg}
        loading={saving}
      >
        <AppInput
          label="Organization Name *"
          value={form.organizationName}
          onChangeText={(v) => setForm((p) => ({ ...p, organizationName: v }))}
          placeholder="RestoOrbit Hospitality Group"
        />
        <AppInput
          label="Legal Business Name *"
          value={form.legalBusinessName}
          onChangeText={(v) => setForm((p) => ({ ...p, legalBusinessName: v }))}
          placeholder="RestoOrbit Hospitality LLC"
        />
        <AppInput
          label="Phone Number"
          value={form.phoneNumber}
          onChangeText={(v) => setForm((p) => ({ ...p, phoneNumber: v }))}
          keyboardType="phone-pad"
          placeholder="+1 (555) 234-5678"
        />
        <AppInput
          label="Organization Email"
          value={form.email}
          onChangeText={(v) => setForm((p) => ({ ...p, email: v }))}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="contact@organization.com"
        />
        <View style={styles.twoCol}>
          <AppInput
            label="Currency"
            value={form.currency}
            onChangeText={(v) => setForm((p) => ({ ...p, currency: v }))}
            autoCapitalize="characters"
            style={styles.halfCol}
          />
          <AppInput
            label="Timezone"
            value={form.timezone}
            onChangeText={(v) => setForm((p) => ({ ...p, timezone: v }))}
            style={styles.halfCol}
          />
        </View>
      </MobileModalSheet>
    </ScreenContainer>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  loadingText: { fontSize: typography.sizes.sm, color: colors.textSecondary },
  brandCard: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  orgName: {
    marginTop: spacing.sm,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  legalName: {
    marginTop: 2,
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  editBtn: {
    marginTop: spacing.md,
    width: '100%',
  },
  card: {
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  sectionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.xxs,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xxs,
    gap: spacing.sm,
  },
  label: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  value: {
    flex: 1,
    textAlign: 'right',
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    color: colors.textPrimary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  emptyText: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  branchInfo: { flex: 1 },
  branchName: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.textPrimary },
  branchAddr: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: 2 },
  twoCol: { flexDirection: 'row', gap: spacing.sm },
  halfCol: { flex: 1 },
});
