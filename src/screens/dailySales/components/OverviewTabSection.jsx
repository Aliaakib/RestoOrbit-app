import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppCard } from '@/components/ui/AppCard';
import {
  calculateDenominationTotal,
  calculateLaborPercent,
  calculateSafeBillsTotal,
  calculateSafeCoinsBreakdown,
  calculateYearlyVariance,
  REGISTER_KEYS,
} from '@/screens/dailySales/dailySalesUtils';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { formatCurrency, formatSignedCurrency } from '@/utils/formatters';

function CurrencyInputRow({ label, helper, value, onChange }) {
  const [text, setText] = useState(() => String(value ?? 0));
  const [focused, setFocused] = useState(false);

  const display = focused ? text : String(Number(value ?? 0));

  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {helper ? <Text style={styles.fieldHelper}>{helper}</Text> : null}
      <View style={styles.currencyWrap}>
        <Text style={styles.currencySymbol}>$</Text>
        <TextInput
          value={display}
          onFocus={() => {
            setFocused(true);
            setText(Number(value ?? 0) === 0 ? '' : String(value));
          }}
          onBlur={() => {
            setFocused(false);
            const parsed = Number.parseFloat(text);
            const normalized = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
            setText(String(normalized));
            onChange(normalized);
          }}
          onChangeText={(raw) => {
            const sanitized = raw.replace(/[^0-9.]/g, '');
            setText(sanitized);
            const parsed = Number.parseFloat(sanitized);
            onChange(Number.isNaN(parsed) ? 0 : Math.max(0, parsed));
          }}
          keyboardType="decimal-pad"
          selectTextOnFocus
          style={styles.currencyInput}
        />
      </View>
    </View>
  );
}

function CountStepper({ value, onChange }) {
  const count = Number(value) || 0;
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        disabled={count <= 0}
        onPress={() => onChange(Math.max(0, count - 1))}
        style={[styles.stepBtn, count <= 0 && styles.stepDisabled]}
      >
        <Ionicons name="remove" size={14} color={colors.textPrimary} />
      </Pressable>
      <TextInput
        value={String(count)}
        onChangeText={(raw) => {
          const cleaned = raw.replace(/[^0-9]/g, '');
          onChange(cleaned === '' ? 0 : Math.max(0, Number.parseInt(cleaned, 10) || 0));
        }}
        keyboardType="number-pad"
        selectTextOnFocus
        style={styles.stepInput}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => onChange(count + 1)}
        style={styles.stepBtn}
      >
        <Ionicons name="add" size={14} color={colors.primary} />
      </Pressable>
    </View>
  );
}

function SmallNumberUnitInput({ value, unit, max, onChange }) {
  return (
    <View style={styles.unitInputWrap}>
      <TextInput
        value={String(Number(value) || 0)}
        onChangeText={(raw) => {
          const cleaned = raw.replace(/[^0-9]/g, '');
          let parsed = cleaned === '' ? 0 : Number.parseInt(cleaned, 10) || 0;
          if (typeof max === 'number') parsed = Math.min(max, parsed);
          onChange(Math.max(0, parsed));
        }}
        keyboardType="number-pad"
        selectTextOnFocus
        style={styles.unitInput}
      />
      <Text style={styles.unitText}>{unit}</Text>
    </View>
  );
}

/**
 * Tab 3 of ShiftEntry mirroring OverviewSection.jsx:
 * Sales & Labor, Service Metrics, Yearly Sales Comparison (Shift 2 only),
 * Register Reconciliation Overview (6 KPIs + 3 drawers), and Notes (0/500).
 */
export function OverviewTabSection({
  shiftName = 'Shift 1',
  overviewData = {},
  registersData = {},
  safeCountData = {},
  onUpdateOverview,
}) {
  const isShift2 = shiftName === 'Shift 2';

  const netSales = Number(overviewData.netSales ?? 0);
  const laborCost = Number(overviewData.laborCost ?? 0);
  const laborPercent = useMemo(
    () => calculateLaborPercent(laborCost, netSales),
    [laborCost, netSales]
  );

  const safeTotal = useMemo(() => {
    const billsTotal = calculateSafeBillsTotal(safeCountData.bills || []);
    const coinsBreakdown = calculateSafeCoinsBreakdown(safeCountData.coins || []);
    return Number((billsTotal + coinsBreakdown.totalCoins).toFixed(2));
  }, [safeCountData.bills, safeCountData.coins]);
  const priorBaseline = Number(safeCountData.priorShiftBaseline ?? 1000.0);
  const safeVariance = Number((safeTotal - priorBaseline).toFixed(2));

  const yearlyVariance = useMemo(
    () => calculateYearlyVariance(overviewData.thisYearSales, overviewData.lastYearSales),
    [overviewData.thisYearSales, overviewData.lastYearSales]
  );

  const registerRows = useMemo(
    () =>
      REGISTER_KEYS.map((key) => {
        const reg = registersData[key] || {};
        const cashOnHand = Number(
          (
            calculateDenominationTotal(reg.bills || []) +
            calculateDenominationTotal(reg.coins || [])
          ).toFixed(2)
        );
        const cashPerRegister = Number(reg.cashPerRegister) || 0;
        const externalCredit = Number(reg.externalCreditCard) || 0;
        const refund = Number(reg.refund) || 0;
        const overShort = Number((cashOnHand - cashPerRegister).toFixed(2));
        return {
          id: key,
          register: reg.name || key,
          cashier: reg.cashier || 'Unassigned',
          cashOnHand,
          cashPerRegister,
          externalCredit,
          refund,
          overShort,
        };
      }),
    [registersData]
  );

  const reconSummary = useMemo(() => {
    const totalCashOnHand = registerRows.reduce((s, r) => s + r.cashOnHand, 0);
    const totalCashPerRegister = registerRows.reduce((s, r) => s + r.cashPerRegister, 0);
    const totalExternalCredit = registerRows.reduce((s, r) => s + r.externalCredit, 0);
    const totalRefund = registerRows.reduce((s, r) => s + r.refund, 0);
    const totalOverShort = Number((totalCashOnHand - totalCashPerRegister).toFixed(2));
    return {
      totalCashOnHand,
      totalCashPerRegister,
      totalExternalCredit,
      totalRefund,
      totalOverShort,
    };
  }, [registerRows]);

  const notesValue = overviewData.notes || '';
  const isOverShortNeg = reconSummary.totalOverShort < 0;
  const isOverShortPos = reconSummary.totalOverShort > 0;

  return (
    <View style={styles.container}>
      {/* 1. Sales & Labor Card */}
      <AppCard style={styles.card}>
        <Text style={styles.cardTitle}>Sales & Labor</Text>
        <Text style={styles.cardSubtitle}>Enter total POS sales for this shift.</Text>

        <View style={styles.twoCol}>
          <View style={styles.colHalf}>
            <CurrencyInputRow
              label="Net sales (POS)"
              value={overviewData.netSales ?? 0}
              onChange={(val) => onUpdateOverview({ netSales: val })}
            />
          </View>
          <View style={styles.colHalf}>
            <CurrencyInputRow
              label="Labor cost"
              value={overviewData.laborCost ?? 0}
              onChange={(val) => onUpdateOverview({ laborCost: val })}
            />
          </View>
        </View>

        <View style={styles.autoBanner}>
          <View style={styles.autoBannerLeft}>
            <Text style={styles.autoBannerTitle}>Labor % - Auto</Text>
            <Text style={styles.autoBannerSub}>
              (Labor / Net Sales) * 100 · Standard 28–32%
            </Text>
          </View>
          <Text style={styles.autoBannerValue}>{laborPercent.toFixed(2)}%</Text>
        </View>

        {isShift2 ? (
          <CurrencyInputRow
            label="Last Hour Sales"
            helper="Sales for last hour (Shift 2)"
            value={overviewData.lastHourSales ?? 0}
            onChange={(val) => onUpdateOverview({ lastHourSales: val })}
          />
        ) : null}

        <View style={styles.stepperBanner}>
          <View style={styles.autoBannerLeft}>
            <Text style={styles.autoBannerTitle}>No. of Trainees</Text>
            <Text style={styles.autoBannerSub}>
              {Number(overviewData.traineesCount) || 0}{' '}
              {Number(overviewData.traineesCount) === 1 ? 'Trainee' : 'Trainees'} on shift
            </Text>
          </View>
          <CountStepper
            value={overviewData.traineesCount ?? 0}
            onChange={(val) => onUpdateOverview({ traineesCount: val })}
          />
        </View>
      </AppCard>

      {/* 2. Service Metrics Card */}
      <AppCard style={styles.card}>
        <Text style={styles.cardTitle}>Service Metrics</Text>
        <Text style={styles.cardSubtitle}>
          Enter average service time for each metric during {shiftName}.
        </Text>

        <View style={styles.metricRow}>
          <View style={styles.metricInfo}>
            <Text style={styles.metricName}>Front Timer</Text>
            <Text style={styles.metricDesc}>Average front counter service time</Text>
          </View>
          <View style={styles.timePair}>
            <SmallNumberUnitInput
              value={overviewData.frontTimerMinutes ?? overviewData.peakMinutes ?? 0}
              unit="min"
              onChange={(v) => onUpdateOverview({ frontTimerMinutes: v })}
            />
            <SmallNumberUnitInput
              value={overviewData.frontTimerSeconds ?? overviewData.peakSeconds ?? 0}
              unit="sec"
              max={59}
              onChange={(v) => onUpdateOverview({ frontTimerSeconds: v })}
            />
          </View>
        </View>

        <View style={styles.metricRow}>
          <View style={styles.metricInfo}>
            <Text style={styles.metricName}>{shiftName}</Text>
            <Text style={styles.metricDesc}>Average overall shift service time</Text>
          </View>
          <View style={styles.timePair}>
            <SmallNumberUnitInput
              value={overviewData.shiftMinutes ?? 0}
              unit="min"
              onChange={(v) => onUpdateOverview({ shiftMinutes: v })}
            />
            <SmallNumberUnitInput
              value={overviewData.shiftSeconds ?? 0}
              unit="sec"
              max={59}
              onChange={(v) => onUpdateOverview({ shiftSeconds: v })}
            />
          </View>
        </View>

        <View style={styles.metricRow}>
          <View style={styles.metricInfo}>
            <Text style={styles.metricName}>Pulled Cars</Text>
            <Text style={styles.metricDesc}>Drive-thru vehicles held forward</Text>
          </View>
          <CountStepper
            value={overviewData.pulledCars ?? 0}
            onChange={(v) => onUpdateOverview({ pulledCars: v })}
          />
        </View>

        <View style={[styles.metricRow, styles.metricRowLast]}>
          <View style={styles.metricInfo}>
            <Text style={styles.metricName}>Cars Over 4:30</Text>
            <Text style={styles.metricDesc}>Drive-thru cars over 4:30</Text>
          </View>
          <View style={styles.overPair}>
            <TextInput
              value={String(overviewData.carsOver430 ?? 0)}
              onChangeText={(txt) => {
                const cleaned = txt.replace(/[^0-9]/g, '');
                const parsed = cleaned === '' ? 0 : Number.parseInt(cleaned, 10);
                onUpdateOverview({ carsOver430: Number.isNaN(parsed) ? 0 : Math.max(0, parsed) });
              }}
              keyboardType="number-pad"
              selectTextOnFocus
              accessibilityLabel="Cars over 4:30 count"
              style={styles.overInput}
            />
            <Text style={styles.overText}>OVER</Text>
            <TextInput
              value={String(overviewData.carsOver430Total ?? 0)}
              onChangeText={(txt) => {
                const cleaned = txt.replace(/[^0-9]/g, '');
                const parsed = cleaned === '' ? 0 : Number.parseInt(cleaned, 10);
                onUpdateOverview({ carsOver430Total: Number.isNaN(parsed) ? 0 : Math.max(0, parsed) });
              }}
              keyboardType="number-pad"
              selectTextOnFocus
              accessibilityLabel="Cars over 4:30 total"
              style={styles.overInput}
            />
          </View>
        </View>

        <Text style={styles.metricCaption}>
          Minutes: whole numbers 1–15; seconds 0–59. Use average time from service report.
        </Text>
      </AppCard>

      {/* 3. Yearly Sales Comparison (Shift 2 Only) */}
      {isShift2 ? (
        <AppCard style={styles.card}>
          <Text style={styles.cardTitle}>Yearly Sales Comparison</Text>
          <Text style={styles.cardSubtitle}>
            Shift 2 overview - Enter this year and last year sales to calculate variance.
          </Text>

          <View style={styles.twoCol}>
            <View style={styles.colHalf}>
              <CurrencyInputRow
                label="This Year"
                value={overviewData.thisYearSales ?? 0}
                onChange={(v) => onUpdateOverview({ thisYearSales: v })}
              />
            </View>
            <View style={styles.colHalf}>
              <CurrencyInputRow
                label="Last Year"
                value={overviewData.lastYearSales ?? 0}
                onChange={(v) => onUpdateOverview({ lastYearSales: v })}
              />
            </View>
          </View>

          <View
            style={[
              styles.varianceBanner,
              yearlyVariance < 0 && styles.varianceNeg,
              yearlyVariance > 0 && styles.variancePos,
            ]}
          >
            <Text style={styles.varianceBannerLabel}>Variance - Automatic</Text>
            <Text
              style={[
                styles.varianceBannerVal,
                yearlyVariance < 0 && { color: colors.dangerAccent },
                yearlyVariance > 0 && { color: colors.successAccent },
              ]}
            >
              {formatSignedCurrency(yearlyVariance)}
            </Text>
          </View>
        </AppCard>
      ) : null}

      {/* 4. Register Reconciliation Overview */}
      <AppCard style={styles.card}>
        <View style={styles.reconHeaderRow}>
          <View style={styles.reconHeaderLeft}>
            <Text style={styles.cardTitle}>Register reconciliation</Text>
            <Text style={styles.cardSubtitle}>
              All three registers · Calculated automatically
            </Text>
          </View>
          <View style={styles.savedChip}>
            <Text style={styles.savedChipText}>3 OF 3 SAVED</Text>
          </View>
        </View>

        {/* 6 Summary Metric Tiles */}
        <View style={styles.summaryTilesGrid}>
          <View style={styles.summaryTile}>
            <Text style={styles.tileLabel}>Total cash on hand</Text>
            <Text style={styles.tileVal}>{formatCurrency(reconSummary.totalCashOnHand)}</Text>
          </View>
          <View style={styles.summaryTile}>
            <Text style={styles.tileLabel}>Total cash per register</Text>
            <Text style={styles.tileVal}>{formatCurrency(reconSummary.totalCashPerRegister)}</Text>
          </View>
          <View style={styles.summaryTile}>
            <Text style={styles.tileLabel}>External credit card</Text>
            <Text style={styles.tileVal}>{formatCurrency(reconSummary.totalExternalCredit)}</Text>
          </View>
          <View style={styles.summaryTile}>
            <Text style={styles.tileLabel}>Total refund</Text>
            <Text style={styles.tileVal}>{formatCurrency(reconSummary.totalRefund)}</Text>
          </View>
          <View
            style={[
              styles.summaryTile,
              isOverShortNeg && styles.varianceNeg,
              isOverShortPos && styles.variancePos,
            ]}
          >
            <Text style={styles.tileLabel}>Total cash over / short</Text>
            <Text
              style={[
                styles.tileVal,
                isOverShortNeg && { color: colors.dangerAccent },
                isOverShortPos && { color: colors.successAccent },
              ]}
            >
              {formatSignedCurrency(reconSummary.totalOverShort)}
            </Text>
          </View>
          <View style={styles.summaryTile}>
            <Text style={styles.tileLabel}>Total safe count</Text>
            <Text style={[styles.tileVal, { color: colors.primary }]}>
              {formatCurrency(safeTotal)}
            </Text>
            <Text
              style={[
                styles.tileDelta,
                { color: safeVariance >= 0 ? colors.successAccent : colors.dangerAccent },
              ]}
            >
              {formatSignedCurrency(safeVariance)} vs prior
            </Text>
          </View>
        </View>

        {/* 3 Drawer Summary Rows */}
        <View style={styles.drawerRowsWrap}>
          {registerRows.map((row) => {
            const neg = row.overShort < 0;
            const pos = row.overShort > 0;
            return (
              <View key={row.id} style={styles.drawerRow}>
                <View style={styles.drawerRowTop}>
                  <Text style={styles.drawerName}>
                    {row.register}: <Text style={styles.drawerCashier}>{row.cashier}</Text>
                  </Text>
                  <Text
                    style={[
                      styles.drawerOverShort,
                      neg && { color: colors.dangerAccent },
                      pos && { color: colors.successAccent },
                    ]}
                  >
                    {formatSignedCurrency(row.overShort)}
                  </Text>
                </View>
                <View style={styles.drawerSubRow}>
                  <Text style={styles.drawerSubText}>
                    Cash: {formatCurrency(row.cashOnHand)}
                  </Text>
                  <Text style={styles.drawerSubText}>
                    POS: {formatCurrency(row.cashPerRegister)}
                  </Text>
                  <Text style={styles.drawerSubText}>
                    Card: {formatCurrency(row.externalCredit)}
                  </Text>
                  <Text style={styles.drawerSubText}>
                    Ref: {formatCurrency(row.refund)}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </AppCard>

      {/* 5. Shift Notes Card */}
      <AppCard style={styles.card}>
        <View style={styles.notesHeader}>
          <Text style={styles.cardTitle}>Notes</Text>
          <Text style={styles.charCount}>{notesValue.length}/500</Text>
        </View>
        <TextInput
          value={notesValue}
          onChangeText={(txt) => {
            if (txt.length <= 500) onUpdateOverview({ notes: txt });
          }}
          placeholder="Enter shift notes, team member attendance, deviations or handover remarks..."
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={500}
          textAlignVertical="top"
          style={styles.notesInput}
        />
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  card: {
    padding: spacing.sm,
    gap: spacing.xs,
  },
  cardTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  cardSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  colHalf: {
    flex: 1,
  },
  fieldBlock: {
    gap: 3,
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  fieldHelper: {
    fontSize: 10,
    color: colors.textMuted,
  },
  currencyWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xs,
  },
  currencySymbol: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
    marginRight: 4,
  },
  currencyInput: {
    flex: 1,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  autoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    padding: spacing.sm,
    marginTop: 2,
  },
  autoBannerLeft: {
    flex: 1,
    marginRight: spacing.xs,
  },
  autoBannerTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  autoBannerSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  autoBannerValue: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  stepperBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    padding: spacing.sm,
    marginTop: 2,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: {
    opacity: 0.4,
  },
  stepInput: {
    width: 42,
    height: 28,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    textAlign: 'center',
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
    gap: spacing.xs,
  },
  metricRowLast: {
    borderBottomWidth: 0,
  },
  metricInfo: {
    flex: 1,
  },
  metricName: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  metricDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  timePair: {
    flexDirection: 'row',
    gap: 6,
  },
  unitInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 32,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 6,
    gap: 3,
  },
  unitInput: {
    width: 34,
    textAlign: 'center',
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  unitText: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: typography.weights.semibold,
  },
  metricCaption: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
  },
  varianceBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  variancePos: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successAccent,
  },
  varianceNeg: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerAccent,
  },
  varianceBannerLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  varianceBannerVal: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  reconHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  reconHeaderLeft: {
    flex: 1,
  },
  savedChip: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    borderRadius: radii.xs,
  },
  savedChipText: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
  },
  summaryTilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.xs,
    marginVertical: 4,
  },
  summaryTile: {
    width: '48.5%',
    padding: spacing.xs,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tileLabel: {
    fontSize: 10,
    color: colors.textSecondary,
  },
  tileVal: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  tileDelta: {
    fontSize: 10,
    fontWeight: typography.weights.semibold,
    marginTop: 1,
  },
  drawerRowsWrap: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
  drawerRow: {
    padding: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
    backgroundColor: colors.surface,
    gap: 3,
  },
  drawerRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  drawerName: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  drawerCashier: {
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
  drawerOverShort: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  drawerSubRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  drawerSubText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  notesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  charCount: {
    fontSize: 11,
    color: colors.textMuted,
  },
  notesInput: {
    minHeight: 90,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    fontSize: typography.sizes.sm,
    color: colors.textPrimary,
  },
  overPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  overInput: {
    width: 52,
    height: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    textAlign: 'center',
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    paddingHorizontal: 6,
  },
  overText: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
    letterSpacing: 0.5,
  },
});
