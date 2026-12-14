import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { formatCurrency } from '@/utils/formatters';

/**
 * Interactive Denomination Row supporting both +/- stepper buttons and direct keyboard quantity entry.
 */
export function ShiftDenomInputRow({
  label,
  sublabel,
  qty,
  subtotal,
  onChangeQty,
  compact = false,
  allowBlank = false,
}) {
  const isBlank = allowBlank && (qty === '' || qty === null || qty === undefined);
  const numericQty = isBlank ? 0 : Number(qty) || 0;

  return (
    <View style={styles.row}>
      <View style={styles.labelCol}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        {sublabel ? (
          <Text style={styles.sublabel} numberOfLines={1}>
            {sublabel}
          </Text>
        ) : null}
      </View>

      <View style={styles.stepper}>
        <Pressable
          accessibilityRole="button"
          disabled={numericQty <= 0}
          onPress={() => onChangeQty(Math.max(0, numericQty - 1))}
          style={[styles.stepBtn, numericQty <= 0 && styles.stepBtnDisabled]}
        >
          <Ionicons name="remove" size={14} color={colors.textPrimary} />
        </Pressable>

        <TextInput
          value={isBlank ? '' : String(numericQty)}
          onChangeText={(txt) => {
            const cleaned = txt.replace(/[^0-9]/g, '');
            if (cleaned === '') {
              onChangeQty(allowBlank ? '' : 0);
              return;
            }
            const parsed = Number.parseInt(cleaned, 10);
            onChangeQty(Number.isNaN(parsed) ? 0 : Math.max(0, parsed));
          }}
          keyboardType="number-pad"
          selectTextOnFocus
          style={[styles.qtyInput, compact && styles.qtyInputCompact]}
        />

        <Pressable
          accessibilityRole="button"
          onPress={() => onChangeQty(numericQty + 1)}
          style={styles.stepBtn}
        >
          <Ionicons name="add" size={14} color={colors.primary} />
        </Pressable>
      </View>

      <Text style={styles.subtotal}>{formatCurrency(subtotal)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
    gap: spacing.xs,
  },
  labelCol: {
    flex: 1,
  },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  sublabel: {
    fontSize: 11,
    color: colors.textMuted,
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
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  qtyInput: {
    width: 46,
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
  qtyInputCompact: {
    width: 40,
  },
  subtotal: {
    width: 74,
    textAlign: 'right',
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
});
