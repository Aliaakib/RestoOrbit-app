import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { formatDateToYMD, formatUsaDate, getDayCount, parseDateLocal } from '@/screens/dailySales/dailySalesUtils';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function buildMonthCells(year, month) {
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];

  for (let i = 0; i < firstDayOfMonth; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }
  return cells;
}

/**
 * Interactive Business Date / Date Range Picker Modal mirroring web DailySalesFilter calendar popover.
 */
export function DateRangeModal({
  visible,
  onClose,
  isAdmin,
  startDate,
  endDate,
  onConfirm,
  onReset,
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      {visible ? (
        <DateRangeModalBody
          onClose={onClose}
          isAdmin={isAdmin}
          startDate={startDate}
          endDate={endDate}
          onConfirm={onConfirm}
          onReset={onReset}
        />
      ) : null}
    </Modal>
  );
}

function DateRangeModalBody({
  onClose,
  isAdmin,
  startDate,
  endDate,
  onConfirm,
  onReset,
}) {
  const [draftStart, setDraftStart] = useState(() => parseDateLocal(startDate));
  const [draftEnd, setDraftEnd] = useState(() => parseDateLocal(endDate || startDate));
  const [pickingEnd, setPickingEnd] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    const d = parseDateLocal(startDate);
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const today = useMemo(() => parseDateLocal(new Date()), []);
  const todayYmd = useMemo(() => formatDateToYMD(today), [today]);

  const cells = useMemo(
    () => buildMonthCells(viewMonth.year, viewMonth.month),
    [viewMonth.year, viewMonth.month]
  );

  const startYmd = formatDateToYMD(draftStart);
  const endYmd = formatDateToYMD(draftEnd);
  const dayCount = getDayCount(draftStart, isAdmin ? draftEnd : draftStart);

  function handleDayPress(dateObj) {
    const ymd = formatDateToYMD(dateObj);
    if (!isAdmin) {
      if (ymd > todayYmd) return;
      setDraftStart(dateObj);
      setDraftEnd(dateObj);
      return;
    }

    if (!pickingEnd) {
      setDraftStart(dateObj);
      setDraftEnd(dateObj);
      setPickingEnd(true);
    } else if (ymd < startYmd) {
      setDraftStart(dateObj);
      setDraftEnd(dateObj);
    } else {
      setDraftEnd(dateObj);
      setPickingEnd(false);
    }
  }

  function applyQuickPreset(daysBack) {
    const targetEnd = parseDateLocal(new Date());
    const targetStart = new Date(targetEnd);
    targetStart.setDate(targetEnd.getDate() - daysBack);

    if (daysBack === 1 && !isAdmin) {
      setDraftStart(targetStart);
      setDraftEnd(targetStart);
      setViewMonth({ year: targetStart.getFullYear(), month: targetStart.getMonth() });
      return;
    }

    setDraftStart(targetStart);
    setDraftEnd(daysBack === 1 ? targetStart : targetEnd);
    setPickingEnd(false);
    setViewMonth({ year: targetStart.getFullYear(), month: targetStart.getMonth() });
  }

  function shiftMonth(delta) {
    setViewMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>
                {isAdmin ? 'Select Business Date Range' : 'Select Business Date'}
              </Text>
              <Text style={styles.subtitle}>
                {isAdmin
                  ? pickingEnd
                    ? 'Tap end date to complete range'
                    : 'Tap start date or choose a preset'
                  : 'Managers can view current & historical dates'}
              </Text>
            </View>
            <Pressable hitSlop={10} onPress={onClose} accessibilityRole="button">
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Quick Presets */}
          <View style={styles.presetsRow}>
            <Pressable style={styles.presetChip} onPress={() => applyQuickPreset(0)}>
              <Text style={styles.presetText}>Today</Text>
            </Pressable>
            <Pressable style={styles.presetChip} onPress={() => applyQuickPreset(1)}>
              <Text style={styles.presetText}>Yesterday</Text>
            </Pressable>
            {isAdmin ? (
              <Pressable style={styles.presetChip} onPress={() => applyQuickPreset(6)}>
                <Text style={styles.presetText}>Last 7 Days</Text>
              </Pressable>
            ) : null}
          </View>

          {/* Selected Range Readout */}
          <View style={styles.rangeBanner}>
            <View>
              <Text style={styles.rangeLabel}>
                {isAdmin ? 'Selected Range' : 'Business Date'}
              </Text>
              <Text style={styles.rangeValue}>
                {isAdmin
                  ? `${formatUsaDate(draftStart)} – ${formatUsaDate(draftEnd)}`
                  : formatUsaDate(draftStart)}
              </Text>
            </View>
            {isAdmin ? (
              <View style={styles.dayChip}>
                <Text style={styles.dayChipText}>
                  {dayCount} {dayCount === 1 ? 'Day' : 'Days'}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Month Navigation */}
          <View style={styles.monthHeader}>
            <Pressable onPress={() => shiftMonth(-1)} style={styles.monthBtn} hitSlop={8}>
              <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
            </Pressable>
            <Text style={styles.monthTitle}>
              {MONTH_NAMES[viewMonth.month]} {viewMonth.year}
            </Text>
            <Pressable onPress={() => shiftMonth(1)} style={styles.monthBtn} hitSlop={8}>
              <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          {/* Weekday Labels */}
          <View style={styles.weekRow}>
            {WEEKDAYS.map((wd) => (
              <Text key={wd} style={styles.weekdayLabel}>
                {wd}
              </Text>
            ))}
          </View>

          {/* Calendar Grid */}
          <View style={styles.grid}>
            {cells.map((cell, idx) => {
              if (!cell) {
                return <View key={`empty-${idx}`} style={styles.dayCell} />;
              }

              const cellYmd = formatDateToYMD(cell);
              const isDisabled = !isAdmin && cellYmd > todayYmd;
              const isStart = cellYmd === startYmd;
              const isEnd = isAdmin && cellYmd === endYmd;
              const isInRange = isAdmin && cellYmd > startYmd && cellYmd < endYmd;
              const isToday = cellYmd === todayYmd;
              const isSelected = isStart || isEnd;

              return (
                <Pressable
                  key={cellYmd}
                  disabled={isDisabled}
                  onPress={() => handleDayPress(cell)}
                  style={[
                    styles.dayCell,
                    isInRange && styles.dayCellInRange,
                    isSelected && styles.dayCellSelected,
                    isToday && !isSelected && styles.dayCellToday,
                    isDisabled && styles.dayCellDisabled,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isInRange && styles.dayTextInRange,
                      isSelected && styles.dayTextSelected,
                      isDisabled && styles.dayTextDisabled,
                    ]}
                  >
                    {cell.getDate()}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <AppButton
              label="Reset"
              variant="outline"
              onPress={() => {
                onReset();
                onClose();
              }}
              style={styles.footerBtn}
            />
            <AppButton
              label="Done"
              onPress={() => {
                onConfirm(draftStart, isAdmin ? draftEnd : draftStart);
                onClose();
              }}
              style={styles.footerBtn}
            />
          </View>
        </View>
      </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(19, 25, 32, 0.5)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: 2,
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  presetChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  rangeBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  rangeLabel: {
    fontSize: 11,
    fontWeight: typography.weights.semibold,
    color: colors.primaryDark,
  },
  rangeValue: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  dayChip: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
  },
  dayChipText: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.textInverse,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  monthBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  monthTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekdayLabel: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.textMuted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.md,
  },
  dayCell: {
    width: '14.28%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    marginVertical: 1,
  },
  dayCellInRange: {
    backgroundColor: colors.primarySoft,
    borderRadius: 0,
  },
  dayCellSelected: {
    backgroundColor: colors.primary,
    borderRadius: radii.sm,
  },
  dayCellToday: {
    borderWidth: 1,
    borderColor: colors.primary,
  },
  dayCellDisabled: {
    opacity: 0.35,
  },
  dayText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    color: colors.textPrimary,
  },
  dayTextInRange: {
    color: colors.primaryDark,
    fontWeight: typography.weights.semibold,
  },
  dayTextSelected: {
    color: colors.textInverse,
    fontWeight: typography.weights.bold,
  },
  dayTextDisabled: {
    color: colors.textMuted,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  footerBtn: {
    flex: 1,
    minHeight: 44,
  },
});
