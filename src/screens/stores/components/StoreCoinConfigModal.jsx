import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MobileModalSheet } from '@/components/ui/MobileModalSheet';
import { DEFAULT_COIN_CONFIG, storeService } from '@/services/api/storeService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

function clampItemLimits(item) {
  const totalChange = Math.min(999, Math.max(0, parseInt(item.totalChange, 10) || 0));
  const maxMin = totalChange > 0 ? totalChange - 1 : 0;
  const minimumLimit = Math.min(Math.max(0, parseInt(item.minimumLimit, 10) || 0), maxMin);
  return { ...item, totalChange, minimumLimit };
}

function Stepper({ label, value, onStep, onChangeText }) {
  const num = Number(value) || 0;
  return (
    <View style={styles.stepperWrap}>
      <Text style={styles.stepperLabel}>{label}</Text>
      <View style={styles.stepperRow}>
        <Pressable
          onPress={() => onStep(-1)}
          disabled={num <= 0}
          style={[styles.stepBtn, num <= 0 && styles.stepDisabled]}
        >
          <Ionicons name="remove" size={14} color={colors.textPrimary} />
        </Pressable>
        <TextInput
          style={styles.stepInput}
          keyboardType="numeric"
          value={String(value)}
          onChangeText={onChangeText}
          selectTextOnFocus
        />
        <Pressable onPress={() => onStep(1)} style={styles.stepBtn}>
          <Ionicons name="add" size={14} color={colors.textPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

export function StoreCoinConfigModal({ visible, onClose, store }) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState(DEFAULT_COIN_CONFIG);

  useEffect(() => {
    if (!visible || !store) return;
    let active = true;
    setLoading(true);
    storeService
      .getStoreChangeConfig(store.id)
      .then((res) => {
        if (!active) return;
        const list = res?.items || res?.data?.items || DEFAULT_COIN_CONFIG;
        setItems(list.map(clampItemLimits));
      })
      .catch(() => {
        if (active) setItems(DEFAULT_COIN_CONFIG);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, store]);

  function updateItem(id, field, nextVal) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return clampItemLimits({ ...item, [field]: nextVal });
      })
    );
  }

  async function handleSave() {
    if (!store) return;
    setSaving(true);
    try {
      await storeService.updateStoreChangeConfig(store.id, items);
      Alert.alert('Saved', 'Coin & change configuration updated.');
      onClose();
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save change configuration.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <MobileModalSheet
      visible={visible}
      onClose={onClose}
      title="Coin & Change Config"
      subtitle={store ? `${store.name} (${store.code})` : ''}
      primaryLabel="Save Config"
      onPrimaryPress={handleSave}
      loading={saving}
      primaryDisabled={loading}
    >
      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading denomination thresholds...</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {items.map((item) => (
            <View key={item.id} style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemSub}>{item.rollLabel}</Text>
              </View>
              <View style={styles.steppersRow}>
                <Stepper
                  label="Total"
                  value={item.totalChange}
                  onStep={(d) => updateItem(item.id, 'totalChange', (Number(item.totalChange) || 0) + d)}
                  onChangeText={(txt) => updateItem(item.id, 'totalChange', txt.replace(/\D/g, ''))}
                />
                <Stepper
                  label="Min"
                  value={item.minimumLimit}
                  onStep={(d) => updateItem(item.id, 'minimumLimit', (Number(item.minimumLimit) || 0) + d)}
                  onChangeText={(txt) => updateItem(item.id, 'minimumLimit', txt.replace(/\D/g, ''))}
                />
              </View>
            </View>
          ))}
        </View>
      )}
    </MobileModalSheet>
  );
}

const styles = StyleSheet.create({
  loadingWrap: { paddingVertical: spacing.xxl, alignItems: 'center', gap: spacing.sm },
  loadingText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.regular, color: colors.textSecondary },
  list: { gap: spacing.sm },
  itemCard: {
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    gap: spacing.sm,
  },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  itemName: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.textPrimary },
  itemSub: { fontSize: typography.sizes.xs, fontWeight: typography.weights.regular, color: colors.textSecondary },
  steppersRow: { flexDirection: 'row', gap: spacing.xs },
  stepperWrap: { flex: 1 },
  stepperLabel: { fontSize: 11, fontWeight: typography.weights.semibold, color: colors.textSecondary, marginBottom: 4, textAlign: 'center' },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 3,
  },
  stepBtn: {
    width: 26,
    height: 28,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: { opacity: 0.35 },
  stepInput: {
    flex: 1,
    textAlign: 'center',
    fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
    paddingVertical: 2,
  },
});
