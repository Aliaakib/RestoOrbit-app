import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Switch, Text, View } from 'react-native';
import { MobileModalSheet } from './MobileModalSheet';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

/**
 * Shared mobile Module Permissions modal used by both Users Management and Stores Management.
 */
export function ModulePermissionsModal({
  visible,
  onClose,
  title = 'Module Permissions',
  subtitle,
  loadModules,
  onSaveModules,
}) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modules, setModules] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible || !loadModules) return;
    let active = true;
    setLoading(true);
    setError('');
    loadModules()
      .then((res) => {
        if (!active) return;
        const list = res?.modules || res?.data?.modules || [];
        setModules(
          list.map((m) => ({
            ...m,
            moduleKey: m.moduleKey || m.key,
            label: m.label || m.moduleName || m.moduleKey,
            isEnabled: Number(m.isEnabled) === 1 ? 1 : 0,
          }))
        );
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Unable to load module permissions.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, loadModules]);

  const grantedCount = useMemo(
    () => modules.filter((m) => Number(m.isEnabled) === 1).length,
    [modules]
  );
  const allSelected = modules.length > 0 && grantedCount === modules.length;

  function handleToggleAll(val) {
    setModules((prev) => prev.map((m) => ({ ...m, isEnabled: val ? 1 : 0 })));
    setError('');
  }

  function handleToggleOne(moduleKey) {
    setModules((prev) =>
      prev.map((m) =>
        m.moduleKey === moduleKey ? { ...m, isEnabled: Number(m.isEnabled) === 1 ? 0 : 1 } : m
      )
    );
    setError('');
  }

  async function handleSave() {
    const enabledKeys = modules.filter((m) => Number(m.isEnabled) === 1).map((m) => m.moduleKey);
    if (enabledKeys.length === 0) {
      setError('At least one module must be enabled.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSaveModules(enabledKeys);
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to save module permissions.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <MobileModalSheet
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      primaryLabel="Save Permissions"
      onPrimaryPress={handleSave}
      loading={saving}
      primaryDisabled={loading}
    >
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading permissions...</Text>
        </View>
      ) : (
        <>
          <View style={styles.summaryCard}>
            <View style={styles.summaryTextWrap}>
              <Text style={styles.summaryTitle}>Grant All Modules</Text>
              <Text style={styles.summarySub}>
                {grantedCount} of {modules.length} Modules Enabled
              </Text>
            </View>
            <Switch
              value={allSelected}
              onValueChange={handleToggleAll}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.textInverse}
            />
          </View>

          <View style={styles.listWrap}>
            {modules.map((mod) => {
              const enabled = Number(mod.isEnabled) === 1;
              return (
                <View key={mod.moduleKey} style={[styles.modRow, enabled && styles.modRowActive]}>
                  <View style={styles.modInfo}>
                    <View style={styles.modTitleRow}>
                      <Text style={styles.modLabel}>{mod.label}</Text>
                      {mod.tag ? (
                        <View style={styles.tagBadge}>
                          <Text style={styles.tagText}>{mod.tag}</Text>
                        </View>
                      ) : null}
                    </View>
                    {mod.description ? (
                      <Text style={styles.modDesc}>{mod.description}</Text>
                    ) : null}
                  </View>
                  <Switch
                    value={enabled}
                    onValueChange={() => handleToggleOne(mod.moduleKey)}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor={colors.textInverse}
                  />
                </View>
              );
            })}
          </View>
        </>
      )}
    </MobileModalSheet>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    fontSize: typography.sizes.sm, fontWeight: typography.weights.regular,
    color: colors.textSecondary,
  },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  errorText: {
    fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold,
    color: colors.danger,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  summaryTextWrap: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  summaryTitle: {
    fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  summarySub: {
    fontSize: typography.sizes.xs, fontWeight: typography.weights.regular,
    color: colors.primary,
    marginTop: 2,
  },
  listWrap: {
    gap: spacing.sm,
  },
  modRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  modRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceMuted,
  },
  modInfo: {
    flex: 1,
  },
  modTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  modLabel: {
    fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  tagBadge: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  tagText: {
    fontSize: 11, fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  modDesc: {
    fontSize: typography.sizes.xs, fontWeight: typography.weights.regular,
    color: colors.textSecondary,
    marginTop: 3,
  },
});
