import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { MobileModalSheet } from '@/components/ui/MobileModalSheet';
import { DEFAULT_STORE_SHIFT_SCHEDULE } from '@/services/api/storeService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const WEEK_DAYS = [
  { id: 'sunday', label: 'Sunday', short: 'Sun' },
  { id: 'monday', label: 'Monday', short: 'Mon' },
  { id: 'tuesday', label: 'Tuesday', short: 'Tue' },
  { id: 'wednesday', label: 'Wednesday', short: 'Wed' },
  { id: 'thursday', label: 'Thursday', short: 'Thu' },
  { id: 'friday', label: 'Friday', short: 'Fri' },
  { id: 'saturday', label: 'Saturday', short: 'Sat' },
];

const TIME_OPTIONS = [
  '12:00 AM', '12:30 AM', '1:00 AM', '1:30 AM', '2:00 AM', '2:30 AM',
  '3:00 AM', '3:30 AM', '4:00 AM', '4:30 AM', '5:00 AM', '5:30 AM',
  '6:00 AM', '6:30 AM', '7:00 AM', '7:30 AM', '8:00 AM', '8:30 AM',
  '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM',
  '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM',
  '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM',
  '9:00 PM', '9:30 PM', '10:00 PM', '10:30 PM', '11:00 PM', '11:30 PM',
];

function cloneSchedule(src) {
  const base = src || DEFAULT_STORE_SHIFT_SCHEDULE;
  const out = {};
  WEEK_DAYS.forEach(({ id }) => {
    const day = base[id] || DEFAULT_STORE_SHIFT_SCHEDULE[id];
    out[id] = {
      isOpen: Boolean(day?.isOpen),
      shift1: { ...(day?.shift1 || { enabled: true, from: '8:00 AM', to: '4:00 PM' }) },
      shift2: { ...(day?.shift2 || { enabled: true, from: '4:00 PM', to: '12:00 AM' }) },
    };
  });
  return out;
}

export function StoreShiftTimingModal({ visible, onClose, store, onSaveShiftTiming }) {
  const [selectedDay, setSelectedDay] = useState('monday');
  const [schedule, setSchedule] = useState(() => cloneSchedule(store?.shiftSchedule));
  const [saving, setSaving] = useState(false);
  const [timePicker, setTimePicker] = useState(null); // { shiftKey: 'shift1'|'shift2', bound: 'from'|'to' }

  const currentDay = schedule[selectedDay] || DEFAULT_STORE_SHIFT_SCHEDULE.monday;

  function updateDay(patch) {
    setSchedule((prev) => ({
      ...prev,
      [selectedDay]: { ...prev[selectedDay], ...patch },
    }));
  }

  function updateShift(shiftKey, patch) {
    setSchedule((prev) => ({
      ...prev,
      [selectedDay]: {
        ...prev[selectedDay],
        [shiftKey]: { ...prev[selectedDay][shiftKey], ...patch },
      },
    }));
  }

  async function handleSave() {
    if (!store) return;
    setSaving(true);
    try {
      await onSaveShiftTiming(store.id, schedule);
      onClose();
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save shift timings.');
    } finally {
      setSaving(false);
    }
  }

  const currentSelectedTime = timePicker
    ? currentDay[timePicker.shiftKey]?.[timePicker.bound]
    : '';

  return (
    <MobileModalSheet
      visible={visible}
      onClose={() => {
        setTimePicker(null);
        onClose();
      }}
      onBackPress={timePicker ? () => setTimePicker(null) : null}
      scrollable={!timePicker}
      title={
        timePicker
          ? `Select ${timePicker.shiftKey === 'shift1' ? 'Shift 1' : 'Shift 2'} ${
              timePicker.bound === 'from' ? 'Start' : 'End'
            } Time`
          : 'Store Shift Timing'
      }
      subtitle={store ? `${store.name} (${store.code})` : ''}
      primaryLabel="Save Timings"
      onPrimaryPress={timePicker ? undefined : handleSave}
      loading={saving}
    >
      {timePicker ? (
        <FlatList
          data={TIME_OPTIONS}
          keyExtractor={(t) => t}
          contentContainerStyle={styles.pickerListContent}
          renderItem={({ item: t }) => {
            const selected = t === currentSelectedTime;
            return (
              <Pressable
                onPress={() => {
                  updateShift(timePicker.shiftKey, { [timePicker.bound]: t });
                  setTimePicker(null);
                }}
                style={({ pressed }) => [
                  styles.pickerItem,
                  selected && styles.pickerItemSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.pickerItemText, selected && styles.pickerItemTextSelected]}>
                  {t}
                </Text>
                {selected ? <Ionicons name="checkmark-circle" size={18} color={colors.primary} /> : null}
              </Pressable>
            );
          }}
        />
      ) : (
        <>
          {/* Day Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayTabsRow}>
            {WEEK_DAYS.map((day) => {
              const active = selectedDay === day.id;
              const isOpen = schedule[day.id]?.isOpen;
              return (
                <Pressable
                  key={day.id}
                  onPress={() => setSelectedDay(day.id)}
                  style={[styles.dayTab, active && styles.dayTabActive]}
                >
                  <Text style={[styles.dayTabText, active && styles.dayTabTextActive]}>
                    {day.short}
                  </Text>
                  <View style={[styles.dot, { backgroundColor: isOpen ? colors.success : colors.textMuted }]} />
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Open / Closed Switch */}
          <View style={styles.openCard}>
            <View style={styles.openTextWrap}>
              <Text style={styles.openTitle}>
                {WEEK_DAYS.find((d) => d.id === selectedDay)?.label} Operations
              </Text>
              <Text style={styles.openSub}>
                {currentDay.isOpen ? 'Store is open for scheduled shifts' : 'Store is closed on this day'}
              </Text>
            </View>
            <Switch
              value={currentDay.isOpen}
              onValueChange={(val) => updateDay({ isOpen: val })}
              trackColor={{ false: colors.border, true: colors.success }}
              thumbColor={colors.textInverse}
            />
          </View>

          {/* Shift 1 & Shift 2 */}
          {['shift1', 'shift2'].map((shiftKey, idx) => {
            const shift = currentDay[shiftKey];
            const disabled = !currentDay.isOpen;
            return (
              <View key={shiftKey} style={[styles.shiftCard, disabled && styles.shiftCardDisabled]}>
                <View style={styles.shiftHeader}>
                  <Text style={styles.shiftTitle}>Shift {idx + 1}</Text>
                  <Switch
                    disabled={disabled}
                    value={Boolean(shift.enabled)}
                    onValueChange={(val) => updateShift(shiftKey, { enabled: val })}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor={colors.textInverse}
                  />
                </View>

                <View style={styles.timeRow}>
                  <View style={styles.timeCol}>
                    <Text style={styles.timeLabel}>From</Text>
                    <Pressable
                      disabled={disabled || !shift.enabled}
                      onPress={() => setTimePicker({ shiftKey, bound: 'from' })}
                      style={[styles.timeBtn, (disabled || !shift.enabled) && styles.timeBtnDisabled]}
                    >
                      <Ionicons name="time-outline" size={15} color={colors.primary} />
                      <Text style={styles.timeBtnText}>{shift.from}</Text>
                    </Pressable>
                  </View>

                  <View style={styles.timeCol}>
                    <Text style={styles.timeLabel}>To</Text>
                    <Pressable
                      disabled={disabled || !shift.enabled}
                      onPress={() => setTimePicker({ shiftKey, bound: 'to' })}
                      style={[styles.timeBtn, (disabled || !shift.enabled) && styles.timeBtnDisabled]}
                    >
                      <Ionicons name="time-outline" size={15} color={colors.primary} />
                      <Text style={styles.timeBtnText}>{shift.to}</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          })}
        </>
      )}
    </MobileModalSheet>
  );
}

const styles = StyleSheet.create({
  dayTabsRow: { gap: spacing.xs, paddingBottom: 4 },
  dayTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  dayTabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dayTabText: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold, color: colors.textSecondary },
  dayTabTextActive: { color: colors.textInverse },
  dot: { width: 7, height: 7, borderRadius: radii.full },
  openCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  openTextWrap: { flex: 1, paddingRight: spacing.sm },
  openTitle: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.textPrimary },
  openSub: { fontSize: typography.sizes.xs, fontWeight: typography.weights.regular, color: colors.textSecondary, marginTop: 2 },
  shiftCard: {
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  shiftCardDisabled: { opacity: 0.5 },
  shiftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  shiftTitle: { fontSize: typography.sizes.md, fontWeight: typography.weights.bold, color: colors.textPrimary },
  timeRow: { flexDirection: 'row', gap: spacing.sm },
  timeCol: { flex: 1 },
  timeLabel: { fontSize: typography.sizes.xs, fontWeight: typography.weights.regular, color: colors.textSecondary, marginBottom: 4 },
  timeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  timeBtnDisabled: { opacity: 0.5 },
  timeBtnText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: colors.textPrimary },
  pickerListContent: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerItemSelected: {
    backgroundColor: colors.primarySoft,
  },
  pickerItemText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.medium, color: colors.textPrimary },
  pickerItemTextSelected: { color: colors.primaryDark, fontWeight: typography.weights.bold },
  pressed: { opacity: 0.75 },
});
