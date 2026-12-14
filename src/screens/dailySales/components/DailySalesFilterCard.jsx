import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppCard } from '@/components/ui/AppCard';
import { formatUsaDate, getDayCount } from '@/screens/dailySales/dailySalesUtils';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { DateRangeModal } from './DateRangeModal';
import { SelectModal } from './SelectModal';

const SHIFT_DROPDOWN_OPTIONS = [
  { value: 'All', label: 'All Shifts' },
  { value: 'Shift 1', label: 'Shift 1', subtitle: 'Morning / Lunch' },
  { value: 'Shift 2', label: 'Shift 2', subtitle: 'Evening / Dinner' },
];

/**
 * Filter bar mirroring DailySalesFilter.jsx: Date Range, Store Location, Shift, Submit, and Reset.
 */
export function DailySalesFilterCard({
  filters,
  isAdmin,
  assignedStore,
  storeOptions = [],
  onFilterApply,
  onReset,
  loading = false,
}) {
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [storeModalOpen, setStoreModalOpen] = useState(false);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);

  const [draftStore, setDraftStore] = useState(filters.store);
  const [draftShift, setDraftShift] = useState(filters.shift);
  const [draftStart, setDraftStart] = useState(filters.startDate);
  const [draftEnd, setDraftEnd] = useState(filters.endDate);

  const canSelectStore = isAdmin || storeOptions.length > 1;

  useEffect(() => {
    setDraftStore(canSelectStore ? filters.store : assignedStore?.id || filters.store);
    setDraftShift(filters.shift || 'All');
    setDraftStart(filters.startDate);
    setDraftEnd(isAdmin ? filters.endDate : filters.startDate);
  }, [filters, isAdmin, canSelectStore, assignedStore?.id]);

  const selectedStoreLabel =
    storeOptions.find((s) => String(s.id) === String(canSelectStore ? draftStore : assignedStore?.id))
      ?.name ||
    assignedStore?.name ||
    'All Stores';

  const dayCount = getDayCount(draftStart, isAdmin ? draftEnd : draftStart);
  const dateDisplay = isAdmin
    ? `${formatUsaDate(draftStart)} – ${formatUsaDate(draftEnd)}`
    : formatUsaDate(draftStart);

  function handleSubmit() {
    onFilterApply({
      store: canSelectStore ? draftStore : assignedStore?.id || draftStore,
      shift: draftShift,
      startDate: draftStart,
      endDate: isAdmin ? draftEnd : draftStart,
    });
  }

  function handleReset() {
    const today = new Date();
    const defaultStore = canSelectStore ? 'all' : assignedStore?.id || 'all';
    setDraftStore(defaultStore);
    setDraftShift('All');
    setDraftStart(today);
    setDraftEnd(today);
    onReset();
  }

  return (
    <>
      <AppCard style={styles.card}>
        {/* Date Selector Field */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Date</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setDateModalOpen(true)}
            style={({ pressed }) => [styles.selectorBtn, pressed && styles.pressed]}
          >
            <View style={styles.selectorLeft}>
              <Ionicons name="calendar-outline" size={18} color={colors.primary} />
              <Text style={styles.selectorValue} numberOfLines={1}>
                {dateDisplay}
              </Text>
            </View>
            {isAdmin ? (
              <View style={styles.dayBadge}>
                <Text style={styles.dayBadgeText}>
                  {dayCount} {dayCount === 1 ? 'Day' : 'Days'}
                </Text>
              </View>
            ) : (
              <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
            )}
          </Pressable>
        </View>

        {/* Store Location & Shift Row */}
        <View style={styles.twoColRow}>
          <View style={styles.colHalf}>
            <Text style={styles.fieldLabel}>Store Location</Text>
            <Pressable
              accessibilityRole="button"
              disabled={!canSelectStore}
              onPress={() => setStoreModalOpen(true)}
              style={({ pressed }) => [
                styles.selectorBtn,
                !canSelectStore && styles.selectorDisabled,
                pressed && canSelectStore && styles.pressed,
              ]}
            >
              <View style={styles.selectorLeft}>
                <Ionicons name="storefront-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.selectorValue} numberOfLines={1}>
                  {selectedStoreLabel}
                </Text>
              </View>
              {canSelectStore ? (
                <Ionicons name="chevron-down" size={15} color={colors.textMuted} />
              ) : (
                <Ionicons name="lock-closed-outline" size={14} color={colors.textMuted} />
              )}
            </Pressable>
          </View>

          <View style={styles.colHalf}>
            <Text style={styles.fieldLabel}>Shift</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShiftModalOpen(true)}
              style={({ pressed }) => [styles.selectorBtn, pressed && styles.pressed]}
            >
              <View style={styles.selectorLeft}>
                <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.selectorValue} numberOfLines={1}>
                  {draftShift === 'All' ? 'All Shifts' : draftShift}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={15} color={colors.textMuted} />
            </Pressable>
          </View>
        </View>

        {/* Submit + Reset Row */}
        <View style={styles.actionsRow}>
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={handleSubmit}
            style={({ pressed }) => [
              styles.submitBtn,
              pressed && styles.pressed,
              loading && styles.disabledBtn,
            ]}
          >
            <Ionicons name="funnel-outline" size={16} color={colors.textInverse} />
            <Text style={styles.submitText}>{loading ? 'Loading...' : 'Submit'}</Text>
          </Pressable>

          <Pressable
            accessibilityLabel="Reset Filters"
            accessibilityRole="button"
            onPress={handleReset}
            style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
          >
            <Ionicons name="refresh-outline" size={19} color={colors.textSecondary} />
          </Pressable>
        </View>
      </AppCard>

      <DateRangeModal
        visible={dateModalOpen}
        onClose={() => setDateModalOpen(false)}
        isAdmin={isAdmin}
        startDate={draftStart}
        endDate={draftEnd}
        onConfirm={(s, e) => {
          setDraftStart(s);
          setDraftEnd(e);
        }}
        onReset={handleReset}
      />

      <SelectModal
        visible={storeModalOpen}
        onClose={() => setStoreModalOpen(false)}
        title="Select Store Location"
        options={storeOptions.map((s) => ({
          value: s.id,
          label: s.name,
          subtitle: s.code ? `Code #${s.code}` : undefined,
        }))}
        selectedValue={draftStore}
        onSelect={(val) => setDraftStore(val)}
        searchable
        searchPlaceholder="Search stores..."
      />

      <SelectModal
        visible={shiftModalOpen}
        onClose={() => setShiftModalOpen(false)}
        title="Select Shift"
        options={SHIFT_DROPDOWN_OPTIONS}
        selectedValue={draftShift}
        onSelect={(val) => setDraftShift(val)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.sm,
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  fieldGroup: {
    gap: 4,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  selectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 42,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.xs,
  },
  selectorDisabled: {
    backgroundColor: colors.surfaceMuted,
  },
  selectorLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  selectorValue: {
    flex: 1,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  dayBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  dayBadgeText: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.primaryDark,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  colHalf: {
    flex: 1,
    gap: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: 2,
  },
  submitBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  submitText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textInverse,
  },
  resetBtn: {
    width: 44,
    minHeight: 42,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
  disabledBtn: {
    opacity: 0.65,
  },
});
