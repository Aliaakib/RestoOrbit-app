import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { evaluateLocalChangeReport } from '@/screens/dailySales/dailySalesUtils';
import { dailySalesService } from '@/services/api/dailySalesService';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

function normalizeTriggeredRow(row) {
  const assignedQty = Number(row.assignedQty) || 0;
  const minimumLimit = Number(row.minimumLimit) || 0;
  const rawQty = row.category === 'note' ? row.currentQty : row.thresholdQty;
  const isEntered = rawQty !== '' && rawQty !== null && rawQty !== undefined && Number.isFinite(Number(rawQty));
  const currentQty = isEntered ? Math.max(0, Number(rawQty)) : 0;
  const isLow = isEntered && assignedQty > 0 && minimumLimit > 0 && currentQty <= minimumLimit;
  const unitValue = assignedQty > 0 ? (Number(row.assignedValue) || 0) / assignedQty : 0;
  const shortfallQty = isLow ? Math.max(0, assignedQty - currentQty) : 0;
  const bringAmount = isLow
    ? row.bringAmount !== undefined && row.bringAmount !== null
      ? Number(row.bringAmount) || 0
      : Number((shortfallQty * unitValue).toFixed(2))
    : 0;
  const rawName = String(row.name || '').trim();
  const subject = row.category === 'note' ? `${rawName} Bills` : rawName.split('·')[0].trim() || rawName;
  const message = `${subject} have reached their minimum limit. Please bring $${bringAmount.toFixed(2)} to replenish.`;

  return {
    ...row,
    status: isLow ? 'low' : 'ok',
    shortfallQty,
    bringAmount,
    message,
  };
}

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
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(() =>
    evaluateLocalChangeReport({ safeCountData, changeConfig })
  );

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

  const { triggeredCoinRows, triggeredNoteRows, alertCount, totalBringAmount } = useMemo(() => {
    const localEval = evaluateLocalChangeReport({ safeCountData, changeConfig });
    const localRowsById = new Map(
      [...(localEval.coinRows || []), ...(localEval.noteRows || [])].map((r) => [r.id, r])
    );
    const mergeWithLiveQty = (row) => {
      const localRow = localRowsById.get(row.id);
      if (!localRow) return row;
      return {
        ...row,
        currentQty: localRow.currentQty,
        thresholdQty: localRow.thresholdQty,
      };
    };

    const coins = (report?.coinRows || []).map(mergeWithLiveQty).map(normalizeTriggeredRow).filter((r) => r.status === 'low');
    const notes = (report?.noteRows || []).map(mergeWithLiveQty).map(normalizeTriggeredRow).filter((r) => r.status === 'low');
    const all = [...coins, ...notes];
    const total = Number(all.reduce((s, r) => s + (r.bringAmount || 0), 0).toFixed(2));
    return {
      triggeredCoinRows: coins,
      triggeredNoteRows: notes,
      alertCount: all.length,
      totalBringAmount: total,
    };
  }, [report, safeCountData, changeConfig]);

  function renderSection(title, rows) {
    if (!rows || rows.length === 0) return null;
    return (
      <View style={styles.tableCard}>
        <View style={styles.tableHeader}>
          <Text style={styles.tableTitle}>{title}</Text>
          <View style={styles.alertPill}>
            <Text style={styles.alertPillText}>
              {rows.length} Alert{rows.length === 1 ? '' : 's'}
            </Text>
          </View>
        </View>
        {rows.map((row) => (
          <View key={row.id} style={styles.row}>
            <View style={styles.rowTop}>
              <Text style={styles.rowName}>{row.name}</Text>
              <Text style={styles.rowSub}>{row.sublabel}</Text>
            </View>
            <Text style={styles.rowMessage}>{row.message}</Text>
          </View>
        ))}
      </View>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Change Report</Text>
              <Text style={styles.subtitle}>
                {storeName || 'Store'} {storeCode ? `• #${storeCode}` : ''}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null}

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.inventoryTitle}>Minimum Limit Alerts</Text>

            {alertCount > 0 ? (
              <View style={styles.summaryCard}>
                <View style={styles.summaryTextCol}>
                  <Text style={styles.summaryLabel}>Total Replenishment Amount Needed</Text>
                  <Text style={styles.summarySub}>
                    Total change to bring back across {alertCount} minimum limit alert
                    {alertCount === 1 ? '' : 's'}
                  </Text>
                </View>
                <Text style={styles.summaryAmount}>${totalBringAmount.toFixed(2)}</Text>
              </View>
            ) : (
              <View style={styles.okCard}>
                <Ionicons name="checkmark-circle" size={20} color={colors.successAccent} />
                <View style={styles.summaryTextCol}>
                  <Text style={styles.okTitle}>All Configured Denominations Are Sufficient</Text>
                  <Text style={styles.okSub}>
                    No coins or bills have reached their minimum limit. No replenishment needed.
                  </Text>
                </View>
              </View>
            )}

            {renderSection('Coins & Rolls', triggeredCoinRows)}
            {renderSection('Notes (Bills)', triggeredNoteRows)}
          </ScrollView>

          <AppButton label="Close" onPress={onClose} style={styles.closeBtn} />
        </View>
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
  inventoryTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
    marginBottom: spacing.md,
  },
  summaryTextCol: {
    flex: 1,
    gap: 2,
  },
  summaryLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.dangerAccent,
  },
  summarySub: {
    fontSize: 11,
    color: colors.dangerAccent,
  },
  summaryAmount: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.extrabold,
    color: colors.danger,
  },
  okCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.successAccent,
    backgroundColor: colors.surfaceMuted,
    marginBottom: spacing.md,
  },
  okTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  okSub: {
    fontSize: 11,
    color: colors.textSecondary,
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
  alertPill: {
    backgroundColor: colors.danger,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  alertPillText: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: '#FFFFFF',
  },
  row: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderLeftWidth: 3,
    borderLeftColor: colors.danger,
    borderBottomWidth: 1,
    borderBottomColor: colors.surface,
    gap: 4,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rowName: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  rowSub: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  rowMessage: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: colors.dangerAccent,
    lineHeight: 18,
  },
  closeBtn: {
    minHeight: 44,
  },
});
