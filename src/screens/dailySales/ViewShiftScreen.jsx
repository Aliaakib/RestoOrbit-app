import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppCard } from '@/components/ui/AppCard';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAuth } from '@/hooks/useAuth';
import { APP_ROUTES } from '@/navigation/routes';
import { SafeDetailsModal } from '@/screens/dailySales/components/SafeDetailsModal';
import { WhatsAppReportModal } from '@/screens/dailySales/components/WhatsAppReportModal';
import {
  buildViewShiftReportData,
  checkIsAdminUser,
  formatTimeTaken,
} from '@/screens/dailySales/dailySalesUtils';
import { dailySalesService } from '@/services/api/dailySalesService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { formatCurrency, formatSignedCurrency } from '@/utils/formatters';

/**
 * Complete Submitted Shift Audit Report mirroring resto-orbit-frontend ViewShift.jsx.
 */
export function ViewShiftScreen({ route, navigation }) {
  const { user } = useAuth();
  const isAdmin = useMemo(() => checkIsAdminUser(user), [user]);

  const routeShiftRecord = route.params?.shiftRecord || null;
  const shiftId =
    route.params?.shiftId || routeShiftRecord?.shiftCode || routeShiftRecord?.id || '';

  const [loading, setLoading] = useState(Boolean(shiftId));
  const [rawShift, setRawShift] = useState(routeShiftRecord);
  const [activeDrawerIdx, setActiveDrawerIdx] = useState(0);
  const [safeDetailsOpen, setSafeDetailsOpen] = useState(false);
  const [whatsappModal, setWhatsappModal] = useState({ visible: false, data: null });

  const loadShift = useCallback(async () => {
    if (!shiftId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await dailySalesService.getShiftById(shiftId);
      if (data) setRawShift(data);
    } catch (err) {
      if (!routeShiftRecord) {
        Alert.alert('Load Error', err?.message || 'Failed to load shift report.');
      }
    } finally {
      setLoading(false);
    }
  }, [shiftId, routeShiftRecord]);

  useFocusEffect(
    useCallback(() => {
      loadShift();
    }, [loadShift])
  );

  const report = useMemo(() => buildViewShiftReportData(rawShift), [rawShift]);

  const reconciliationTotals = useMemo(() => {
    const rows = report?.registerReconciliation || [];
    return {
      cashOnHand: rows.reduce((s, r) => s + (Number(r.cashOnHand) || 0), 0),
      cashPerRegister: rows.reduce((s, r) => s + (Number(r.cashPerRegister) || 0), 0),
      externalCredit: rows.reduce((s, r) => s + (Number(r.externalCredit) || 0), 0),
      refund: rows.reduce((s, r) => s + (Number(r.refund) || 0), 0),
      overShort: rows.reduce((s, r) => s + (Number(r.overShort) || 0), 0),
    };
  }, [report?.registerReconciliation]);

  const totalDrawersCash = useMemo(
    () =>
      (report?.completeRegisterDetails || []).reduce(
        (sum, d) => sum + (Number(d.cashReported ?? d.cashOnHand ?? 0) || 0),
        0
      ),
    [report?.completeRegisterDetails]
  );

  async function handleExportShare() {
    if (!report) return;
    const summaryLines = [
      `${report.reportName} - ${report.shift}`,
      `Status: ${report.status}`,
      `Date: ${report.date} (${report.shiftTime})`,
      `Store: ${report.store}`,
      `Manager: ${report.manager}`,
      `Net Sales: ${formatCurrency(report.kpis.netSales)}`,
      `Total Cash: ${formatCurrency(report.kpis.totalCash)}`,
      `Over / Short: ${formatSignedCurrency(report.kpis.overShort)}`,
      `Labor %: ${report.kpis.laborPercent.toFixed(2)}%`,
      `Safe Count: ${formatCurrency(report.safeCount.totalSafeCount)}`,
      report.shiftNotes?.notes ? `Notes: ${report.shiftNotes.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await Share.share({
        title: `${report.shift} Audit Report`,
        message: summaryLines,
      });
    } catch {
      // ignore user cancel
    }
  }

  async function handleWhatsAppShare() {
    if (!report) return;
    try {
      const wa = await dailySalesService.getWhatsAppReport(report.shiftCode || report.id);
      setWhatsappModal({ visible: true, data: wa });
    } catch (err) {
      Alert.alert('WhatsApp Report', err?.message || 'Unable to generate WhatsApp summary.');
    }
  }

  if (loading && !report) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.centerText}>Loading shift audit report...</Text>
      </View>
    );
  }

  if (!report) {
    return (
      <View style={styles.centerBox}>
        <Text style={styles.centerText}>Shift report not found.</Text>
      </View>
    );
  }

  const isShift2 = report.shift === 'Shift 2';
  const overShortVal = Number(report.kpis.overShort || 0);
  const isOverShortNeg = overShortVal < 0;
  const isOverShortPos = overShortVal > 0;
  const timeTakenDisplay =
    report.timeTakenFormatted || formatTimeTaken(report.timeTakenSeconds);
  const hasTimeTaken = Boolean(report.timeTakenFormatted || report.timeTakenSeconds);

  const safeVar = Number(report.safeCount.variance || 0);
  const safeVarLabel =
    safeVar === 0 ? 'Balanced' : safeVar > 0 ? 'Surplus' : 'Deficit';

  const drawers = report.completeRegisterDetails || [];
  const activeDrawer = drawers[activeDrawerIdx] || drawers[0];

  return (
    <ScreenContainer scrollable edges={['left', 'right', 'bottom']}>
      {/* 1. View Shift Title & Action Bar */}
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>View Shift</Text>
        <Text style={styles.pageSubtitle}>
          Comprehensive end-of-shift cash drawer reconciliation, sales, labor & operational service
          audit.
        </Text>

        <View style={styles.actionBar}>
          <Pressable
            accessibilityRole="button"
            onPress={handleExportShare}
            style={({ pressed }) => [styles.actionBtnPrimary, pressed && styles.pressed]}
          >
            <Ionicons name="share-outline" size={16} color={colors.textInverse} />
            <Text style={styles.actionBtnPrimaryText}>Export / Share</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={handleWhatsAppShare}
            style={({ pressed }) => [styles.actionBtnWa, pressed && styles.pressed]}
          >
            <Ionicons name="logo-whatsapp" size={16} color={colors.successAccent} />
            <Text style={styles.actionBtnWaText}>WhatsApp</Text>
          </Pressable>

          {isAdmin ? (
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate(APP_ROUTES.SHIFT_ENTRY, {
                  shiftId: report.shiftCode || report.id,
                  shiftRecord: rawShift,
                  editMode: true,
                })
              }
              style={({ pressed }) => [styles.actionBtnOutline, pressed && styles.pressed]}
            >
              <Ionicons name="create-outline" size={16} color={colors.primary} />
              <Text style={styles.actionBtnOutlineText}>Edit</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* 2. Report Metadata Card */}
      <AppCard style={styles.metaCard}>
        <View style={styles.metaBanner}>
          <View style={styles.metaBannerLeft}>
            <View style={styles.docIconBox}>
              <Ionicons name="document-text" size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.reportOverline}>{report.reportName}</Text>
              <Text style={styles.shiftHeading}>{report.shift}</Text>
            </View>
          </View>

          <View style={styles.metaBadgesCol}>
            <StatusBadge label={`Status : ${report.status}`} tone="success" />
            {isAdmin && hasTimeTaken ? (
              <View style={styles.timeTakenBadge}>
                <Ionicons name="timer-outline" size={12} color={colors.primaryDark} />
                <Text style={styles.timeTakenText}>Time : {timeTakenDisplay}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {report.lastSyncTime ? (
          <View style={styles.lastSyncStrip}>
            <Text style={styles.lastSyncText}>
              <Text style={styles.boldText}>Last Sync : </Text>
              {report.lastSyncTime} · {report.lastSyncUser}
            </Text>
          </View>
        ) : null}

        <View style={styles.metaGrid}>
          <View style={styles.metaCell}>
            <Text style={styles.metaCellLabel}>DATE</Text>
            <Text style={styles.metaCellValue}>{report.date}</Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaCellLabel}>SHIFT TIME</Text>
            <Text style={styles.metaCellValue}>{report.shiftTime}</Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaCellLabel}>STORE</Text>
            <Text style={styles.metaCellValue}>{report.store}</Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaCellLabel}>MANAGER</Text>
            <Text style={styles.metaCellValue}>{report.manager}</Text>
          </View>
        </View>

        <View style={styles.contextStrip}>
          <View style={styles.contextBox}>
            <Ionicons name="sunny-outline" size={16} color={colors.warningDark} />
            <View style={styles.contextTextWrap}>
              <Text style={styles.contextLabel}>WEATHER CONDITIONS</Text>
              <Text style={styles.contextValue}>{report.weather}</Text>
            </View>
          </View>
          <View style={styles.contextBox}>
            <Ionicons name="flag-outline" size={16} color={colors.primary} />
            <View style={styles.contextTextWrap}>
              <Text style={styles.contextLabel}>SPECIAL EVENT & TRAFFIC</Text>
              <Text style={styles.contextValue}>{report.event}</Text>
            </View>
          </View>
        </View>
      </AppCard>

      {/* 3. KPI Cards (Net Sales, Total Cash, Over/Short, Labor %) */}
      <View style={styles.kpiGrid}>
        <StatCard
          title="Net Sales"
          value={formatCurrency(report.kpis.netSales)}
          icon="cash-outline"
          tone="primary"
          style={styles.kpiHalf}
        />
        <StatCard
          title="Total Cash"
          value={formatCurrency(report.kpis.totalCash)}
          icon="wallet-outline"
          tone="info"
          style={styles.kpiHalf}
        />
        <StatCard
          title="Over / Short"
          value={formatSignedCurrency(overShortVal)}
          icon="swap-vertical-outline"
          tone={isOverShortNeg ? 'danger' : 'success'}
          valueColor={
            isOverShortNeg
              ? colors.dangerAccent
              : isOverShortPos
                ? colors.successAccent
                : colors.textPrimary
          }
          style={styles.kpiHalf}
        />
        <StatCard
          title="Labor %"
          value={`${Number(report.kpis.laborPercent || 0).toFixed(2)}%`}
          icon="people-outline"
          tone="warning"
          style={styles.kpiHalf}
        />
      </View>

      {/* 4. Register Reconciliation Summary */}
      <AppCard style={styles.sectionCard}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardHeaderLeft}>
            <Text style={styles.sectionTitle}>Register Reconciliation</Text>
            <Text style={styles.sectionSubtitle}>
              Audited drawer closing balances & discrepancies
            </Text>
          </View>
          <StatusBadge
            label={`${report.registerReconciliation.length} Drawers`}
            tone="neutral"
          />
        </View>

        {report.registerReconciliation.map((row) => {
          const neg = row.overShort < 0;
          const pos = row.overShort > 0;
          return (
            <View key={row.id} style={styles.reconRow}>
              <View style={styles.reconTop}>
                <View>
                  <Text style={styles.reconTitle}>{row.register}</Text>
                  <Text style={styles.reconCashier}>Cashier: {row.cashier}</Text>
                </View>
                <Text
                  style={[
                    styles.reconOverShort,
                    neg && { color: colors.dangerAccent },
                    pos && { color: colors.successAccent },
                  ]}
                >
                  {formatSignedCurrency(row.overShort)}
                </Text>
              </View>
              <View style={styles.reconMetrics}>
                <Text style={styles.reconMini}>
                  Cash: <Text style={styles.boldText}>{formatCurrency(row.cashOnHand)}</Text>
                </Text>
                <Text style={styles.reconMini}>
                  POS: <Text style={styles.boldText}>{formatCurrency(row.cashPerRegister)}</Text>
                </Text>
                <Text style={styles.reconMini}>
                  Card: <Text style={styles.boldText}>{formatCurrency(row.externalCredit)}</Text>
                </Text>
                <Text style={styles.reconMini}>
                  Ref: <Text style={styles.boldText}>{formatCurrency(row.refund)}</Text>
                </Text>
              </View>
            </View>
          );
        })}

        <View style={styles.shiftTotalFooter}>
          <View>
            <Text style={styles.shiftTotalLabel}>Shift Total</Text>
            <Text style={styles.shiftTotalSub}>
              POS {formatCurrency(reconciliationTotals.cashPerRegister)} · Card{' '}
              {formatCurrency(reconciliationTotals.externalCredit)} · Ref{' '}
              {formatCurrency(reconciliationTotals.refund)}
            </Text>
          </View>
          <View style={styles.shiftTotalRight}>
            <Text style={styles.shiftTotalCash}>
              {formatCurrency(reconciliationTotals.cashOnHand)}
            </Text>
            <Text
              style={[
                styles.shiftTotalDelta,
                reconciliationTotals.overShort < 0
                  ? { color: colors.dangerAccent }
                  : { color: colors.successAccent },
              ]}
            >
              {formatSignedCurrency(reconciliationTotals.overShort)}
            </Text>
          </View>
        </View>
      </AppCard>

      {/* 5. Complete Register Details (3 Drawers with Switcher) */}
      <AppCard style={styles.sectionCard}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardHeaderLeft}>
            <Text style={styles.sectionTitle}>Complete Register Details</Text>
            <Text style={styles.sectionSubtitle}>
              Denomination quantities & reported totals per drawer
            </Text>
          </View>
          <StatusBadge
            label={`Total: ${formatCurrency(totalDrawersCash)}`}
            tone="success"
          />
        </View>

        <View style={styles.drawerTabs}>
          {drawers.map((d, idx) => {
            const active = idx === activeDrawerIdx;
            return (
              <Pressable
                key={d.id}
                onPress={() => setActiveDrawerIdx(idx)}
                style={[styles.drawerTab, active && styles.drawerTabActive]}
              >
                <Text
                  style={[styles.drawerTabText, active && styles.drawerTabTextActive]}
                  numberOfLines={1}
                >
                  {d.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {activeDrawer ? (
          <View style={styles.drawerDetailBox}>
            <View style={styles.drawerDetailHeader}>
              <View style={styles.drawerHeaderLeft}>
                <View style={styles.drawerIcon}>
                  <Ionicons
                    name={activeDrawer.type === 'drive-thru' ? 'car-outline' : 'desktop-outline'}
                    size={16}
                    color={colors.primary}
                  />
                </View>
                <View>
                  <Text style={styles.drawerDetailTitle}>{activeDrawer.name}</Text>
                  <Text style={styles.drawerDetailSub}>
                    Cashier: {activeDrawer.cashier}
                  </Text>
                </View>
              </View>
              <Text style={styles.drawerCode}>{activeDrawer.code}</Text>
            </View>

            <View style={styles.denomHeaderRow}>
              <Text style={[styles.denomHeaderCell, styles.flex2]}>DENOM.</Text>
              <Text style={[styles.denomHeaderCell, styles.center]}>QTY</Text>
              <Text style={[styles.denomHeaderCell, styles.right]}>TOTAL</Text>
            </View>

            {(activeDrawer.denominations || []).map((den, i) => (
              <View
                key={`${den.id}-${i}`}
                style={[styles.denomRow, i % 2 === 1 && styles.denomRowAlt]}
              >
                <Text style={[styles.denomLabel, styles.flex2]}>{den.denom}</Text>
                <Text style={[styles.denomQty, styles.center]}>{den.qty}</Text>
                <Text style={[styles.denomTotal, styles.right]}>
                  {formatCurrency(den.total)}
                </Text>
              </View>
            ))}

            <View style={styles.drawerSummaryFooter}>
              <View style={styles.drawerSummaryLine}>
                <Text style={styles.drawerSummaryLabel}>Cash · Reported detail</Text>
                <Text style={styles.drawerSummaryCash}>
                  {formatCurrency(activeDrawer.cashReported)}
                </Text>
              </View>
              <View style={styles.drawerSummaryLine}>
                <Text style={styles.drawerSummarySubLabel}>External Credit Card</Text>
                <Text style={styles.drawerSummarySubVal}>
                  {formatCurrency(activeDrawer.externalCredit)}
                </Text>
              </View>
              <View style={styles.drawerSummaryLine}>
                <Text style={styles.drawerSummarySubLabel}>Refunds</Text>
                <Text style={styles.drawerSummarySubVal}>
                  {formatCurrency(activeDrawer.refunds)}
                </Text>
              </View>
            </View>
          </View>
        ) : null}
      </AppCard>

      {/* 6. Safe Count Breakdown */}
      <AppCard style={styles.sectionCard}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardHeaderLeft}>
            <Text style={styles.sectionTitle}>Safe Count Breakdown</Text>
            <Text style={styles.sectionSubtitle}>
              Vault cash auditing & prior shift variance
            </Text>
          </View>
          <Pressable
            onPress={() => setSafeDetailsOpen(true)}
            style={({ pressed }) => [styles.viewDetailsBtn, pressed && styles.pressed]}
          >
            <Text style={styles.viewDetailsText}>View Details</Text>
          </Pressable>
        </View>

        <View style={styles.threeColGrid}>
          <View style={styles.subMetricCard}>
            <Text style={styles.subMetricLabel}>BILLS</Text>
            <Text style={styles.subMetricValue}>
              {formatCurrency(report.safeCount.billsTotal)}
            </Text>
            <Text style={styles.subMetricHint}>Currency stacks</Text>
          </View>
          <View style={styles.subMetricCard}>
            <Text style={styles.subMetricLabel}>COIN ROLLS</Text>
            <Text style={styles.subMetricValue}>
              {formatCurrency(report.safeCount.rollsTotal)}
            </Text>
            <Text style={styles.subMetricHint}>Bank rolls</Text>
          </View>
        </View>

        <View style={styles.safeTotalBox}>
          <View>
            <Text style={styles.subMetricLabel}>TOTAL SAFE COUNT</Text>
            <Text style={styles.safeGrandVal}>
              {formatCurrency(report.safeCount.totalSafeCount)}
            </Text>
          </View>
          <View style={styles.safeVarRight}>
            <Text
              style={[
                styles.safeVarText,
                { color: safeVar < 0 ? colors.dangerAccent : colors.successAccent },
              ]}
            >
              {formatSignedCurrency(safeVar)} {safeVarLabel}
            </Text>
            <Text style={styles.subMetricHint}>vs prior shift</Text>
          </View>
        </View>
      </AppCard>

      {/* 7. Sales & Labor Card */}
      <AppCard style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Sales & Labor</Text>
        <Text style={styles.sectionSubtitle}>
          Shift wage expenditure, productivity index & staff training
        </Text>

        <View style={styles.kpiGridCompact}>
          <View style={styles.subMetricCard}>
            <Text style={styles.subMetricLabel}>NET SALES</Text>
            <Text style={styles.subMetricValue}>
              {formatCurrency(report.salesAndLabor.netSales)}
            </Text>
            <Text style={styles.subMetricHint}>Total Shift Revenue</Text>
          </View>

          <View style={styles.subMetricCard}>
            <Text style={styles.subMetricLabel}>LABOR $</Text>
            <Text style={styles.subMetricValue}>
              {formatCurrency(report.salesAndLabor.laborCost)}
            </Text>
            <Text style={styles.subMetricHint}>
              {report.salesAndLabor.laborPercent.toFixed(1)}% Labor Ratio
            </Text>
          </View>

          {isShift2 ? (
            <View style={styles.subMetricCard}>
              <Text style={styles.subMetricLabel}>LAST HOUR SALES</Text>
              <Text style={styles.subMetricValue}>
                {formatCurrency(report.salesAndLabor.lastHourSales || 0)}
              </Text>
              <Text style={styles.subMetricHint}>Sales for last hour</Text>
            </View>
          ) : null}

          <View style={styles.subMetricCard}>
            <Text style={styles.subMetricLabel}>NO. OF TRAINEES</Text>
            <Text style={styles.subMetricValue}>
              {report.salesAndLabor.traineesCount}{' '}
              {report.salesAndLabor.traineesCount === 1 ? 'Trainee' : 'Trainees'}
            </Text>
            <Text style={styles.subMetricHint}>Lead: {report.salesAndLabor.leadTrainer}</Text>
          </View>
        </View>
      </AppCard>

      {/* 8. Yearly Sales Comparison (Shift 2 Only) */}
      {isShift2 ? (
        <AppCard style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Yearly Sales Comparison</Text>
          <Text style={styles.sectionSubtitle}>
            Shift 2 - Year-over-year revenue reconciliation & variance analysis
          </Text>

          <View style={styles.kpiGridCompact}>
            <View style={styles.subMetricCard}>
              <Text style={styles.subMetricLabel}>THIS YEAR</Text>
              <Text style={styles.subMetricValue}>
                {formatCurrency(report.yearlySales.thisYear)}
              </Text>
            </View>
            <View style={styles.subMetricCard}>
              <Text style={styles.subMetricLabel}>LAST YEAR</Text>
              <Text style={styles.subMetricValue}>
                {formatCurrency(report.yearlySales.lastYear)}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.yearlyVarianceBox,
              report.yearlySales.variance < 0 && styles.varianceNeg,
              report.yearlySales.variance > 0 && styles.variancePos,
            ]}
          >
            <Text style={styles.subMetricLabel}>VARIANCE</Text>
            <Text
              style={[
                styles.yearlyVarianceVal,
                report.yearlySales.variance < 0 && { color: colors.dangerAccent },
                report.yearlySales.variance > 0 && { color: colors.successAccent },
              ]}
            >
              {formatSignedCurrency(report.yearlySales.variance)}
            </Text>
          </View>
        </AppCard>
      ) : null}

      {/* 9. Service Metrics */}
      <AppCard style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Service Metrics</Text>
        <Text style={styles.sectionSubtitle}>
          Front counter speed of service & drive-thru timer audits
        </Text>

        {report.serviceMetrics.map((m, idx) => (
          <View
            key={m.metric}
            style={[
              styles.serviceRow,
              idx === report.serviceMetrics.length - 1 && styles.serviceRowLast,
            ]}
          >
            <View style={styles.serviceLeft}>
              <Text style={styles.serviceTitle}>{m.metric}</Text>
              <Text style={styles.serviceDesc}>{m.desc}</Text>
            </View>
            <Text style={styles.serviceValue}>{m.value}</Text>
          </View>
        ))}
      </AppCard>

      {/* 10. Shift Notes */}
      <AppCard style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Shift Notes</Text>
        <Text style={styles.sectionSubtitle}>
          Closing remarks, operational handover logs & manager sign-off
        </Text>

        <View style={styles.notesQuoteBox}>
          <Text style={styles.notesQuoteText}>
            &ldquo;
            {report.shiftNotes.notes ||
              'No shift notes entered for this shift reconciliation.'}
            &rdquo;
          </Text>
          <View style={styles.notesFooter}>
            <Text style={styles.notesMeta}>
              Logged by: <Text style={styles.boldText}>{report.shiftNotes.supervisor}</Text>
            </Text>
            {report.shiftNotes.timestamp ? (
              <Text style={styles.notesMeta}>{report.shiftNotes.timestamp}</Text>
            ) : null}
          </View>
        </View>
      </AppCard>

      <SafeDetailsModal
        visible={safeDetailsOpen}
        onClose={() => setSafeDetailsOpen(false)}
        safeCount={report.safeCount}
      />

      <WhatsAppReportModal
        visible={whatsappModal.visible}
        data={whatsappModal.data}
        onClose={() => setWhatsappModal({ visible: false, data: null })}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: spacing.sm,
  },
  centerText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  pageHeader: {
    marginBottom: spacing.sm,
    gap: 4,
  },
  pageTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  pageSubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  actionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  actionBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.sm,
  },
  actionBtnPrimaryText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textInverse,
  },
  actionBtnWa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.successSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.sm,
  },
  actionBtnWaText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.successAccent,
  },
  actionBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.sm,
  },
  actionBtnOutlineText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  metaCard: {
    padding: 0,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  metaBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.xs,
  },
  metaBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  docIconBox: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportOverline: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  shiftHeading: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  metaBadgesCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  timeTakenBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
  },
  timeTakenText: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.primaryDark,
  },
  lastSyncStrip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  lastSyncText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  boldText: {
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing.sm,
    rowGap: spacing.sm,
  },
  metaCell: {
    width: '50%',
    paddingRight: spacing.xs,
  },
  metaCellLabel: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.textMuted,
    letterSpacing: 0.4,
  },
  metaCellValue: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  contextStrip: {
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
  },
  contextBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xs,
  },
  contextTextWrap: {
    flex: 1,
  },
  contextLabel: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.textMuted,
  },
  contextValue: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
    marginTop: 1,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
    marginBottom: spacing.sm,
  },
  kpiHalf: {
    width: '48.5%',
  },
  sectionCard: {
    padding: spacing.sm,
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  cardHeaderLeft: {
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
    marginTop: 1,
  },
  reconRow: {
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
    gap: 4,
  },
  reconTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reconTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  reconCashier: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  reconOverShort: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  reconMetrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  reconMini: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  shiftTotalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    padding: spacing.xs,
    marginTop: 2,
  },
  shiftTotalLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  shiftTotalSub: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 1,
  },
  shiftTotalRight: {
    alignItems: 'flex-end',
  },
  shiftTotalCash: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  shiftTotalDelta: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
  },
  drawerTabs: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    padding: 4,
    borderRadius: radii.sm,
    gap: 4,
  },
  drawerTab: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: radii.xs,
  },
  drawerTabActive: {
    backgroundColor: colors.surface,
  },
  drawerTabText: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
  },
  drawerTabTextActive: {
    color: colors.primary,
  },
  drawerDetailBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
  drawerDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    padding: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  drawerHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  drawerIcon: {
    width: 30,
    height: 30,
    borderRadius: radii.xs,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerDetailTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  drawerDetailSub: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  drawerCode: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  denomHeaderRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xs,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  denomHeaderCell: {
    flex: 1,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.textMuted,
  },
  denomRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xs,
    paddingVertical: 6,
  },
  denomRowAlt: {
    backgroundColor: colors.surfaceMuted,
  },
  denomLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  denomQty: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  denomTotal: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  flex2: {
    flex: 2,
  },
  center: {
    flex: 1,
    textAlign: 'center',
  },
  right: {
    flex: 1.2,
    textAlign: 'right',
  },
  drawerSummaryFooter: {
    padding: spacing.xs,
    backgroundColor: colors.surfaceMuted,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 4,
  },
  drawerSummaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  drawerSummaryLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  drawerSummaryCash: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.successAccent,
  },
  drawerSummarySubLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  drawerSummarySubVal: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  viewDetailsBtn: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 5,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  viewDetailsText: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  threeColGrid: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  kpiGridCompact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.xs,
    marginTop: 2,
  },
  subMetricCard: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xs,
  },
  subMetricLabel: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.textMuted,
    letterSpacing: 0.4,
  },
  subMetricValue: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  subMetricHint: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
  },
  safeTotalBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  safeGrandVal: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  safeVarRight: {
    alignItems: 'flex-end',
  },
  safeVarText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  yearlyVarianceBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.sm,
  },
  variancePos: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successAccent,
  },
  varianceNeg: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerAccent,
  },
  yearlyVarianceVal: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  serviceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
    gap: spacing.sm,
  },
  serviceRowLast: {
    borderBottomWidth: 0,
  },
  serviceLeft: {
    flex: 1,
  },
  serviceTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  serviceDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  serviceValue: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  notesQuoteBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  notesQuoteText: {
    fontSize: typography.sizes.sm,
    color: colors.textPrimary,
    lineHeight: 20,
  },
  notesFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  notesMeta: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.84,
  },
});
