import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppCard } from '@/components/ui/AppCard';
import { ChangeReportModal } from '@/screens/dailySales/components/ChangeReportModal';
import { ShiftDenomInputRow } from '@/screens/dailySales/components/ShiftDenomInputRow';
import {
  calculateSafeBillsTotal,
  calculateSafeCoinsBreakdown,
  evaluateLocalChangeReport,
} from '@/screens/dailySales/dailySalesUtils';
import { dailySalesService } from '@/services/api/dailySalesService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { formatCurrency, formatSignedCurrency } from '@/utils/formatters';

function CoinQtyStepper({ value, onChange }) {
  const num = Number(value) || 0;
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        disabled={num <= 0}
        onPress={() => onChange(Math.max(0, num - 1))}
        style={[styles.stepBtn, num <= 0 && styles.stepBtnDisabled]}
      >
        <Ionicons name="remove" size={13} color={colors.textPrimary} />
      </Pressable>
      <TextInput
        value={String(num)}
        onChangeText={(txt) => {
          const cleaned = txt.replace(/[^0-9]/g, '');
          const parsed = cleaned === '' ? 0 : Number.parseInt(cleaned, 10);
          onChange(Number.isNaN(parsed) ? 0 : Math.max(0, parsed));
        }}
        keyboardType="number-pad"
        selectTextOnFocus
        style={styles.qtyInput}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => onChange(num + 1)}
        style={styles.stepBtn}
      >
        <Ionicons name="add" size={13} color={colors.primary} />
      </Pressable>
    </View>
  );
}

/**
 * Tab 2 of ShiftEntry mirroring SafeCountSection.jsx:
 * Change Report button + modal, Bills table, Loose Coins & Rolls table, and Summary Banner.
 */
export function SafeCountTabSection({
  safeCountData,
  onUpdateSafeCount,
  storeId,
  storeName,
  storeCode,
}) {
  const [changeReportOpen, setChangeReportOpen] = useState(false);
  const [storeChangeConfig, setStoreChangeConfig] = useState(null);

  useEffect(() => {
    let mounted = true;
    if (!storeId) {
      return undefined;
    }
    dailySalesService
      .getStoreChangeConfig(storeId)
      .then((cfg) => {
        if (mounted) setStoreChangeConfig(cfg);
      })
      .catch(() => {
        if (mounted) setStoreChangeConfig(null);
      });
    return () => {
      mounted = false;
    };
  }, [storeId]);

  const effectiveChangeConfig = storeId ? storeChangeConfig : null;

  const bills = useMemo(() => safeCountData?.bills || [], [safeCountData?.bills]);
  const coins = useMemo(() => safeCountData?.coins || [], [safeCountData?.coins]);
  const priorShiftBaseline = Number(safeCountData?.priorShiftBaseline ?? 1000.0);

  const totalBills = useMemo(() => calculateSafeBillsTotal(bills), [bills]);
  const coinBreakdown = useMemo(() => calculateSafeCoinsBreakdown(coins), [coins]);
  const totalSafeCount = Number((totalBills + coinBreakdown.totalCoins).toFixed(2));
  const variance = Number((totalSafeCount - priorShiftBaseline).toFixed(2));
  const isPositive = variance > 0;
  const isNegative = variance < 0;

  const { criticalCount, minimumCount, totalAlertCount } = useMemo(() => {
    const evaluated = evaluateLocalChangeReport({
      safeCountData,
      changeConfig: effectiveChangeConfig,
    });
    const allRows = [...(evaluated.coinRows || []), ...(evaluated.noteRows || [])];
    const crit = allRows.filter((r) => r.status === 'critical').length;
    const min = allRows.filter((r) => r.status === 'low').length;
    return {
      criticalCount: crit,
      minimumCount: min,
      totalAlertCount: crit + min,
    };
  }, [safeCountData, effectiveChangeConfig]);

  function handleUpdateBillQty(billId, newQty) {
    const updated = bills.map((b) => (b.id === billId ? { ...b, qty: newQty } : b));
    onUpdateSafeCount({ bills: updated });
  }

  function handleUpdateCoinQty(coinId, field, newQty) {
    const updated = coins.map((c) => (c.id === coinId ? { ...c, [field]: newQty } : c));
    onUpdateSafeCount({ coins: updated });
  }

  return (
    <View style={styles.container}>
      {/* Header + Change Report Button */}
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={styles.sectionTitle}>Count the cash in your safe</Text>
          <Text style={styles.sectionSubtitle}>
            Enter bill quantities, individual loose coins and whole rolls.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => setChangeReportOpen(true)}
          style={({ pressed }) => [
            styles.changeReportBtn,
            criticalCount > 0
              ? styles.changeReportBtnCritical
              : minimumCount > 0
                ? styles.changeReportBtnWarning
                : null,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name="document-text-outline"
            size={15}
            color={
              criticalCount > 0
                ? colors.danger
                : minimumCount > 0
                  ? colors.warningDark
                  : colors.primary
            }
          />
          <Text
            style={[
              styles.changeReportText,
              criticalCount > 0
                ? { color: colors.danger }
                : minimumCount > 0
                  ? { color: colors.warningDark }
                  : null,
            ]}
          >
            Change Report
          </Text>
          {totalAlertCount > 0 ? (
            <View style={styles.badgeGroup}>
              {criticalCount > 0 ? (
                <View style={[styles.countPill, styles.countPillCritical]}>
                  <Text style={styles.countPillText}>{criticalCount}</Text>
                </View>
              ) : null}
              {minimumCount > 0 ? (
                <View style={[styles.countPill, styles.countPillWarning]}>
                  <Text style={styles.countPillText}>{minimumCount}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </Pressable>
      </View>

      {/* Bills Quantity Table */}
      <AppCard style={styles.tableCard}>
        <View style={styles.tableHeader}>
          <Text style={styles.tableTitle}>Bills Quantity</Text>
        </View>
        <View style={styles.tableBody}>
          {bills.map((bill) => (
            <ShiftDenomInputRow
              key={bill.id}
              label={bill.label}
              qty={bill.qty}
              subtotal={(Number(bill.denom) || 0) * (Number(bill.qty) || 0)}
              onChangeQty={(qty) => handleUpdateBillQty(bill.id, qty)}
            />
          ))}
        </View>
        <View style={styles.tableFooter}>
          <Text style={styles.tableFooterLabel}>Total Bills</Text>
          <Text style={styles.tableFooterValue}>{formatCurrency(totalBills)}</Text>
        </View>
      </AppCard>

      {/* Loose Coins & Rolls Table */}
      <AppCard style={styles.tableCard}>
        <View style={styles.tableHeader}>
          <Text style={styles.tableTitle}>Loose coins & rolls of coins</Text>
        </View>

        <View style={styles.coinsList}>
          {coins.map((coin) => {
            const looseAmt = (Number(coin.denom) || 0) * (Number(coin.looseQty) || 0);
            const rollsAmt = coin.hasRolls
              ? (Number(coin.rollValue) || 0) * (Number(coin.rollsQty) || 0)
              : 0;
            const rowTotal = looseAmt + rollsAmt;

            return (
              <View key={coin.id} style={styles.coinBlock}>
                <View style={styles.coinTopRow}>
                  <View style={styles.coinNameCol}>
                    <Text style={styles.coinName}>{coin.name || coin.label}</Text>
                    <Text style={styles.coinRollDesc}>{coin.rollDesc || coin.sublabel}</Text>
                  </View>
                  <Text style={styles.coinTotal}>{formatCurrency(rowTotal)}</Text>
                </View>

                <View style={styles.coinControlsRow}>
                  <View style={styles.coinControlGroup}>
                    <Text style={styles.controlLabel}>ROLLS QTY</Text>
                    {coin.hasRolls ? (
                      <CoinQtyStepper
                        value={coin.rollsQty}
                        onChange={(val) => handleUpdateCoinQty(coin.id, 'rollsQty', val)}
                      />
                    ) : (
                      <View style={styles.noRollsBox}>
                        <Text style={styles.noRollsText}>—</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.coinControlGroup}>
                    <Text style={styles.controlLabel}>LOOSE QTY</Text>
                    <CoinQtyStepper
                      value={coin.looseQty}
                      onChange={(val) => handleUpdateCoinQty(coin.id, 'looseQty', val)}
                    />
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.tableFooter}>
          <Text style={styles.tableFooterLabel}>Total Coins incl. rolls</Text>
          <Text style={styles.tableFooterValue}>{formatCurrency(coinBreakdown.totalCoins)}</Text>
        </View>
        <Text style={styles.coinCaption}>
          Loose coins: {formatCurrency(coinBreakdown.looseTotal)} · Whole rolls:{' '}
          {formatCurrency(coinBreakdown.rollsTotal)}. Do not include coins inside rolls in the loose
          quantity.
        </Text>
      </AppCard>

      {/* Safe Count Summary Banner */}
      <View style={styles.summaryBanner}>
        <View style={styles.summaryTopRow}>
          <View style={styles.summaryLeft}>
            <Text style={styles.summaryTitle}>Total Safe Count</Text>
            <Text style={styles.summaryBreakdown}>
              {formatCurrency(totalBills)} bills + {formatCurrency(coinBreakdown.looseTotal)} loose +{' '}
              {formatCurrency(coinBreakdown.rollsTotal)} rolls
            </Text>
          </View>
          <Text style={styles.summaryGrandTotal}>{formatCurrency(totalSafeCount)}</Text>
        </View>

        <View
          style={[
            styles.varianceChip,
            isNegative && styles.varianceNeg,
            isPositive && styles.variancePos,
          ]}
        >
          <Text
            style={[
              styles.varianceText,
              isNegative && { color: colors.dangerAccent },
              isPositive && { color: colors.successAccent },
            ]}
          >
            Variance: {formatSignedCurrency(variance)}
          </Text>
          <Text style={styles.variancePrior}>
            (vs prior shift {formatCurrency(priorShiftBaseline)})
          </Text>
        </View>
      </View>

      <Text style={styles.bottomHint}>
        Count only cash physically held in the safe. Register cash is reconciled separately.
      </Text>

      <ChangeReportModal
        visible={changeReportOpen}
        onClose={() => setChangeReportOpen(false)}
        safeCountData={safeCountData}
        storeId={storeId}
        storeName={storeName}
        storeCode={storeCode}
        changeConfig={effectiveChangeConfig}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  headerText: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  changeReportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  changeReportBtnCritical: {
    borderColor: colors.danger,
  },
  changeReportBtnWarning: {
    borderColor: colors.warningDark,
  },
  changeReportText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 2,
  },
  countPill: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPillCritical: {
    backgroundColor: colors.danger,
  },
  countPillWarning: {
    backgroundColor: colors.warningDark,
  },
  countPillText: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: '#FFFFFF',
  },
  tableCard: {
    padding: 0,
    overflow: 'hidden',
  },
  tableHeader: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tableTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  tableBody: {
    paddingHorizontal: spacing.sm,
  },
  tableFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tableFooterLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  tableFooterValue: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  coinsList: {
    paddingHorizontal: spacing.sm,
  },
  coinBlock: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
    gap: spacing.xs,
  },
  coinTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  coinNameCol: {
    flex: 1,
  },
  coinName: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  coinRollDesc: {
    fontSize: 11,
    color: colors.textMuted,
  },
  coinTotal: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  coinControlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  coinControlGroup: {
    flex: 1,
    gap: 4,
  },
  controlLabel: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.textMuted,
    letterSpacing: 0.4,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  qtyInput: {
    width: 44,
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
    paddingHorizontal: 4,
  },
  noRollsBox: {
    height: 28,
    justifyContent: 'center',
  },
  noRollsText: {
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
    fontWeight: typography.weights.semibold,
  },
  coinCaption: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  summaryBanner: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    borderRadius: radii.md,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
  },
  summaryLeft: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.primaryDark,
  },
  summaryBreakdown: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  summaryGrandTotal: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  varianceChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  variancePos: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successAccent,
  },
  varianceNeg: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerAccent,
  },
  varianceText: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  variancePrior: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  bottomHint: {
    fontSize: 11,
    color: colors.textMuted,
    paddingHorizontal: 2,
  },
  pressed: {
    opacity: 0.85,
  },
});
