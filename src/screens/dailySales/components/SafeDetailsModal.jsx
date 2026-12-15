import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import {
  calculateSafeBillsTotal,
  calculateSafeCoinsBreakdown,
  DEFAULT_SAFE_BILLS,
  DEFAULT_SAFE_COINS,
} from '@/screens/dailySales/dailySalesUtils';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { formatCurrency } from '@/utils/formatters';

/**
 * Read-only Safe Count Audit Details Modal mirroring SafeCountBreakdownCard.jsx dialog.
 */
export function SafeDetailsModal({ visible, onClose, safeCount }) {
  const insets = useSafeAreaInsets();
  const bills =
    Array.isArray(safeCount?.bills) && safeCount.bills.length > 0
      ? safeCount.bills
      : DEFAULT_SAFE_BILLS;
  const coins =
    Array.isArray(safeCount?.coins) && safeCount.coins.length > 0
      ? safeCount.coins
      : DEFAULT_SAFE_COINS;

  const billsTotal = calculateSafeBillsTotal(bills);
  const coinBreakdown = calculateSafeCoinsBreakdown(coins);

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Safe Count Audit Details</Text>
              <Text style={styles.subtitle}>
                Vault cash auditing, currency stacks and coin roll reserves
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            {/* Bills Table */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Bills Quantity</Text>
              </View>
              <View style={styles.colHeaderRow}>
                <Text style={[styles.colHeader, styles.flex2]}>DENOMINATION</Text>
                <Text style={[styles.colHeader, styles.center]}>QTY</Text>
                <Text style={[styles.colHeader, styles.right]}>AMOUNT</Text>
              </View>
              {bills.map((b) => {
                const qty = Number(b.qty) || 0;
                const amt = (Number(b.denom) || 0) * qty;
                return (
                  <View key={b.id} style={styles.dataRow}>
                    <Text style={[styles.cellBold, styles.flex2]}>{b.label}</Text>
                    <Text style={[styles.cellMuted, styles.center]}>{qty}</Text>
                    <Text style={[styles.cellBold, styles.right]}>{formatCurrency(amt)}</Text>
                  </View>
                );
              })}
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total Bills</Text>
                <Text style={styles.totalVal}>{formatCurrency(billsTotal)}</Text>
              </View>
            </View>

            {/* Coins & Rolls Table */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Loose Coins & Rolls of Coins</Text>
              </View>
              <View style={styles.colHeaderRow}>
                <Text style={[styles.colHeader, styles.flex2]}>DENOMINATION</Text>
                <Text style={[styles.colHeader, styles.center]}>ROLLS</Text>
                <Text style={[styles.colHeader, styles.center]}>LOOSE</Text>
                <Text style={[styles.colHeader, styles.right]}>TOTAL</Text>
              </View>
              {coins.map((c) => {
                const rolls = c.hasRolls ? Number(c.rollsQty) || 0 : null;
                const loose = Number(c.looseQty) || 0;
                const amt =
                  (Number(c.denom) || 0) * loose +
                  (c.hasRolls ? (Number(c.rollValue) || 0) * (rolls || 0) : 0);

                return (
                  <View key={c.id} style={styles.dataRow}>
                    <View style={styles.flex2}>
                      <Text style={styles.cellBold}>{c.name || c.label}</Text>
                      <Text style={styles.cellSub}>{c.rollDesc || c.sublabel}</Text>
                    </View>
                    <Text style={[styles.cellMuted, styles.center]}>
                      {rolls === null ? '—' : rolls}
                    </Text>
                    <Text style={[styles.cellMuted, styles.center]}>{loose}</Text>
                    <Text style={[styles.cellBold, styles.right]}>{formatCurrency(amt)}</Text>
                  </View>
                );
              })}
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total Coins incl. rolls</Text>
                <Text style={styles.totalVal}>{formatCurrency(coinBreakdown.totalCoins)}</Text>
              </View>
              <Text style={styles.caption}>
                Loose coins: {formatCurrency(coinBreakdown.looseTotal)} · Whole rolls:{' '}
                {formatCurrency(coinBreakdown.rollsTotal)}
              </Text>
            </View>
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
    maxHeight: '88%',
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
  scroll: {
    marginVertical: spacing.sm,
  },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  cardHeader: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cardTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  colHeaderRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  colHeader: {
    flex: 1,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    color: colors.textMuted,
    letterSpacing: 0.4,
  },
  dataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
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
  cellBold: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  cellMuted: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
  cellSub: {
    fontSize: 10,
    color: colors.textMuted,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surfaceMuted,
  },
  totalLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  totalVal: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  caption: {
    fontSize: 11,
    color: colors.textSecondary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surface,
  },
  closeBtn: {
    minHeight: 44,
  },
});
