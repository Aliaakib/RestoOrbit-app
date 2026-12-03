import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { AppCard } from '@/components/ui/AppCard';
import { StatCard } from '@/components/ui/StatCard';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { formatCurrency, formatSignedCurrency } from '@/utils/formatters';

/**
 * 5-KPI Grid mirroring DailySalesKpis.jsx:
 * Net Sales, Cash Over/Short, Safe Count, Shift Progress, and Total Shifts.
 */
export function DailySalesKpiGrid({ summaryData }) {
  const {
    netSales = 0,
    cashOverShort = 0,
    safeCount = 0,
    totalShifts = 0,
    submittedShifts = 0,
    storeLabel = 'All stores',
  } = summaryData || {};

  const isNegative = Number(cashOverShort) < 0;
  const shiftProgressPct =
    totalShifts > 0 ? Math.round((submittedShifts / totalShifts) * 100) : 0;

  return (
    <View style={styles.wrapper}>
      <View style={styles.grid}>
        <StatCard
          title="Net Sales"
          value={formatCurrency(netSales)}
          subtitle="Submitted shifts only"
          icon="cash-outline"
          tone="success"
          style={styles.halfCard}
        />
        <StatCard
          title="Cash Over / Short"
          value={formatSignedCurrency(cashOverShort)}
          subtitle="Submitted cash variance"
          icon="wallet-outline"
          tone={isNegative ? 'danger' : 'success'}
          valueColor={isNegative ? colors.dangerAccent : colors.textPrimary}
          style={styles.halfCard}
        />
        <StatCard
          title="Safe Count"
          value={formatCurrency(safeCount)}
          subtitle="Physical safe balance"
          icon="lock-closed-outline"
          tone="primary"
          style={styles.halfCard}
        />
        <StatCard
          title="Shift Progress"
          value={`${submittedShifts} of ${totalShifts}`}
          subtitle={`Completed · ${shiftProgressPct}%`}
          icon="checkmark-circle-outline"
          tone="success"
          progressPercent={shiftProgressPct}
          style={styles.halfCard}
        />
      </View>

      {/* 5th KPI: Total Shifts (full-width balanced summary card) */}
      <AppCard style={styles.totalCard}>
        <View style={styles.totalLeft}>
          <View style={styles.totalIconBox}>
            <Ionicons name="layers-outline" size={18} color={colors.successAccent} />
          </View>
          <View>
            <Text style={styles.totalTitle}>Total Shifts</Text>
            <Text style={styles.totalSubtitle}>Current filters · {storeLabel}</Text>
          </View>
        </View>
        <Text style={styles.totalValue}>{totalShifts}</Text>
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  halfCard: {
    width: '48.5%',
  },
  totalCard: {
    padding: spacing.sm,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  totalIconBox: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  totalSubtitle: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  totalValue: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
});
