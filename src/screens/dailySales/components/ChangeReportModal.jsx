import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { evaluateLocalChangeReport } from '@/screens/dailySales/dailySalesUtils';
import { dailySalesService } from '@/services/api/dailySalesService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

const STATUS_META = {
  critical: { label: 'Critical Limit', tone: 'danger', rowBg: colors.dangerSoft, accent: colors.dangerAccent },
  low: { label: 'Minimum Limit', tone: 'warning', rowBg: colors.warningSoft, accent: colors.warningDark },
  ok: { label: 'In Stock', tone: 'success', rowBg: colors.surface, accent: colors.successAccent },
};

/**
 * Read-Only Change Report Modal mirroring ChangeReportDialog.jsx.
 */
export function ChangeReportModal({
  visible,
  onClose,
  safeCountData,
  storeId,
  storeName,
  storeCode,
  changeConfig = null,
}) {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(() =>
    evaluateLocalChangeReport({ safeCountData, changeConfig })
  );
  const [selectedItem, setSelectedItem] = useState(null);
  const [viewAlertOpen, setViewAlertOpen] = useState(false);

  useEffect(() => {
    if (!visible) {
      return undefined;
    }
    let mounted = true;
    dailySalesService
      .evaluateChangeReport({
        storeId,
        bills: safeCountData?.bills || [],
        coins: safeCountData?.coins || [],
      })
      .then((res) => {
        if (!mounted) return;
        if (res && Array.isArray(res.coinRows) && Array.isArray(res.noteRows)) {
          setReport(res);
        } else {
          setReport(evaluateLocalChangeReport({ safeCountData, changeConfig }));
        }
      })
      .catch(() => {
        if (mounted) setReport(evaluateLocalChangeReport({ safeCountData, changeConfig }));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [visible, storeId, safeCountData, changeConfig]);

  function handleCloseModal() {
    setSelectedItem(null);
    setViewAlertOpen(false);
    onClose();
  }

  const viewAlertSummary = useMemo(() => {
    const localFallback = evaluateLocalChangeReport({ safeCountData, changeConfig });
    const assignedTotal = Number(
      report?.summary?.assignedTotal ?? localFallback.summary?.assignedTotal ?? 0
    );
    const currentTotal = Number(
      report?.summary?.currentTotal ?? localFallback.summary?.currentTotal ?? 0
    );
    const remainingAmount = Math.max(0, Number((assignedTotal - currentTotal).toFixed(2)));
    const allRows = [...(report?.coinRows || []), ...(report?.noteRows || [])];
    const hasCritical = allRows.some((r) => r.status === 'critical');
    const hasLow = allRows.some((r) => r.status === 'low');
    const severity = hasCritical ? 'critical' : hasLow || remainingAmount > 0 ? 'low' : 'ok';

    return {
      assignedTotal,
      currentTotal,
      remainingAmount,
      hasRemaining: remainingAmount > 0,
      severity,
    };
  }, [report, safeCountData, changeConfig]);

  function renderSection(title, rows) {
    return (
      <View style={styles.tableCard}>
        <View style={styles.tableHeader}>
          <Text style={styles.tableTitle}>{title}</Text>
          <Text style={styles.tableHint}>Tap row for status</Text>
        </View>
        {rows.map((row) => {
          const meta = STATUS_META[row.status] || STATUS_META.ok;
          return (
            <Pressable
              key={row.id}
              onPress={() => setSelectedItem(row)}
              style={[
                styles.row,
                { backgroundColor: meta.rowBg },
                row.status !== 'ok' && { borderLeftWidth: 3, borderLeftColor: meta.accent },
              ]}
            >
              <View style={styles.rowInfo}>
                <Text style={styles.rowName}>{row.name}</Text>
                <Text style={styles.rowSub}>{row.sublabel}</Text>
              </View>
              <View style={styles.rowRight}>
                <Ionicons name="eye-outline" size={16} color={colors.textSecondary} />
              </View>
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleCloseModal}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Change Report</Text>
              <Text style={styles.subtitle}>
                {storeName || 'Store'} {storeCode ? `• #${storeCode}` : ''}
              </Text>
            </View>
            <Pressable onPress={handleCloseModal} hitSlop={10} accessibilityRole="button">
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null}

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <View style={styles.inventoryHeaderRow}>
              <Text style={styles.inventoryTitle}>Denomination Inventory</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setViewAlertOpen(true)}
                style={[
                  styles.viewAlertBtn,
                  {
                    borderColor:
                      viewAlertSummary.severity === 'critical'
                        ? colors.danger
                        : viewAlertSummary.severity === 'low'
                          ? colors.warningDark
                          : colors.primary,
                  },
                ]}
              >
                <Ionicons
                  name={viewAlertSummary.severity === 'ok' ? 'checkmark-circle' : 'warning'}
                  size={14}
                  color={
                    viewAlertSummary.severity === 'critical'
                      ? colors.danger
                      : viewAlertSummary.severity === 'low'
                        ? colors.warningDark
                        : colors.primary
                  }
                />
                <Text
                  style={[
                    styles.viewAlertText,
                    {
                      color:
                        viewAlertSummary.severity === 'critical'
                          ? colors.danger
                          : viewAlertSummary.severity === 'low'
                            ? colors.warningDark
                            : colors.primary,
                    },
                  ]}
                >
                  View Alert
                </Text>
              </Pressable>
            </View>
            {renderSection('Coins & Rolls', report.coinRows)}
            {renderSection('Notes (Bills)', report.noteRows)}
          </ScrollView>

          <AppButton label="Close" onPress={handleCloseModal} style={styles.closeBtn} />
        </View>

        {/* Overall Remaining Change Alert Popup */}
        {viewAlertOpen ? (
          <View style={styles.alertOverlay}>
            <View
              style={[
                styles.alertCard,
                {
                  borderTopColor:
                    viewAlertSummary.severity === 'critical'
                      ? colors.danger
                      : viewAlertSummary.severity === 'low'
                        ? colors.warningDark
                        : colors.successAccent,
                },
              ]}
            >
              <View style={styles.alertHeader}>
                <Text style={styles.alertTitle}>Change Replenishment Alert</Text>
                <Pressable onPress={() => setViewAlertOpen(false)} hitSlop={8}>
                  <Ionicons name="close" size={18} color={colors.textSecondary} />
                </Pressable>
              </View>

              <View
                style={[
                  styles.remainingCard,
                  {
                    backgroundColor:
                      viewAlertSummary.severity === 'critical'
                        ? colors.dangerSoft
                        : viewAlertSummary.severity === 'low'
                          ? colors.warningSoft
                          : colors.surfaceMuted,
                    borderColor:
                      viewAlertSummary.severity === 'critical'
                        ? colors.danger
                        : viewAlertSummary.severity === 'low'
                          ? colors.warningDark
                          : colors.border,
                  },
                ]}
              >
                <View style={styles.remainingTopRow}>
                  <Text style={styles.remainingLabel}>
                    {viewAlertSummary.hasRemaining
                      ? 'Remaining Change Required'
                      : 'Change Level Sufficient'}
                  </Text>
                  <Text
                    style={[
                      styles.remainingAmount,
                      {
                        color:
                          viewAlertSummary.severity === 'critical'
                            ? colors.danger
                            : viewAlertSummary.severity === 'low'
                              ? colors.warningDark
                              : colors.successAccent,
                      },
                    ]}
                  >
                    ${viewAlertSummary.remainingAmount.toFixed(2)}
                  </Text>
                </View>

                <View style={styles.remainingDivider} />

                <Text style={styles.remainingMessage}>
                  {viewAlertSummary.hasRemaining
                    ? `Your safe currently has $${viewAlertSummary.remainingAmount.toFixed(2)} in remaining change needed. Please arrange to bring back $${viewAlertSummary.remainingAmount.toFixed(2)} to restore the safe change balance.`
                    : 'Your safe change balance is complete. No remaining change needs to be brought back at this time.'}
                </Text>
              </View>

              <AppButton
                label="Close"
                onPress={() => setViewAlertOpen(false)}
                style={styles.dismissBtn}
              />
            </View>
          </View>
        ) : null}

        {/* Nested Item Detail Popup */}
        {selectedItem ? (
          <View style={styles.alertOverlay}>
            <View
              style={[
                styles.alertCard,
                {
                  borderTopColor: (STATUS_META[selectedItem.status] || STATUS_META.ok).accent,
                },
              ]}
            >
              <View style={styles.alertHeader}>
                <Text style={styles.alertTitle}>{selectedItem.name}</Text>
                <StatusBadge
                  label={(STATUS_META[selectedItem.status] || STATUS_META.ok).label}
                  tone={(STATUS_META[selectedItem.status] || STATUS_META.ok).tone}
                />
              </View>
              <Text style={styles.alertMessage}>{selectedItem.message}</Text>

              <View style={styles.alertMetrics}>
                <View style={styles.alertMetricBox}>
                  <Text style={styles.alertMetricLabel}>Assigned</Text>
                  <Text style={styles.alertMetricVal}>{selectedItem.assignedQty ?? 0}</Text>
                </View>
                <View style={styles.alertMetricBox}>
                  <Text style={styles.alertMetricLabel}>Counted</Text>
                  <Text style={styles.alertMetricVal}>
                    {selectedItem.category === 'note'
                      ? selectedItem.currentQty ?? 0
                      : selectedItem.thresholdQty ?? 0}
                  </Text>
                </View>
                <View style={styles.alertMetricBox}>
                  <Text style={styles.alertMetricLabel}>Min / Crit</Text>
                  <Text style={styles.alertMetricVal}>
                    {selectedItem.minimumLimit ?? 0} / {selectedItem.criticalLimit ?? 0}
                  </Text>
                </View>
              </View>

              <AppButton
                label="Dismiss"
                onPress={() => setSelectedItem(null)}
                style={styles.dismissBtn}
              />
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(19, 25, 32, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    padding: spacing.md,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  loadingWrap: {
    paddingVertical: spacing.xs,
    alignItems: 'center',
  },
  scroll: {
    marginVertical: spacing.sm,
  },
  tableCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surfaceMuted,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tableTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  tableHint: {
    fontSize: 11,
    color: colors.textMuted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  rowInfo: {
    flex: 1,
    marginRight: spacing.xs,
  },
  rowName: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  rowSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  closeBtn: {
    minHeight: 44,
  },
  alertOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(19, 25, 32, 0.55)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  alertCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderTopWidth: 4,
    gap: spacing.sm,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  alertMessage: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  alertMetrics: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  alertMetricBox: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    padding: spacing.xs,
    alignItems: 'center',
  },
  alertMetricLabel: {
    fontSize: 11,
    color: colors.textMuted,
  },
  alertMetricVal: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  dismissBtn: {
    minHeight: 42,
  },
  inventoryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  inventoryTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  viewAlertBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    backgroundColor: colors.surface,
  },
  viewAlertText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  remainingCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  remainingTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  remainingLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  remainingAmount: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.extrabold,
  },
  remainingDivider: {
    height: 1,
    backgroundColor: colors.border,
    opacity: 0.6,
  },
  remainingMessage: {
    fontSize: typography.sizes.xs,
    lineHeight: 19,
    color: colors.textPrimary,
  },
});
