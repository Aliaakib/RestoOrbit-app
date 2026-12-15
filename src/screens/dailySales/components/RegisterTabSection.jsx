import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppCard } from '@/components/ui/AppCard';
import { SelectModal } from '@/screens/dailySales/components/SelectModal';
import { ShiftDenomInputRow } from '@/screens/dailySales/components/ShiftDenomInputRow';
import {
  calculateDenominationTotal,
  REGISTER_KEYS,
  REGISTER_LABELS,
} from '@/screens/dailySales/dailySalesUtils';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { formatCurrency, formatSignedCurrency } from '@/utils/formatters';

function DecimalAmountField({ label, helper, value, onChange }) {
  const [text, setText] = useState(() => String(value ?? 0));
  const [focused, setFocused] = useState(false);

  const displayValue = focused ? text : String(Number(value ?? 0));

  return (
    <View style={styles.reconField}>
      <Text style={styles.reconLabel}>{label}</Text>
      <View style={styles.currencyInputWrap}>
        <Text style={styles.currencyPrefix}>$</Text>
        <TextInput
          value={displayValue}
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
      <Text style={styles.reconHelper}>{helper}</Text>
    </View>
  );
}

/**
 * Tab 1 of ShiftEntry mirroring RegisterDetailsSection.jsx:
 * Station switcher, Cashier selector, Bills & Coins counters, Cash on Hand banner, and Reconciliation card.
 */
export function RegisterTabSection({
  activeRegisterKey,
  onRegisterKeyChange,
  registersData,
  onUpdateRegister,
  cashierOptions = [],
  requireCashier = true,
  cashierErrors = {},
}) {
  const [cashierModalOpen, setCashierModalOpen] = useState(false);

  const currentRegister = registersData[activeRegisterKey] || registersData['front-left'];
  const currentCashierError = requireCashier ? cashierErrors?.[activeRegisterKey] : '';

  const totalBills = useMemo(
    () => calculateDenominationTotal(currentRegister.bills || []),
    [currentRegister.bills]
  );
  const totalCoins = useMemo(
    () => calculateDenominationTotal(currentRegister.coins || []),
    [currentRegister.coins]
  );
  const totalCashOnHand = Number((totalBills + totalCoins).toFixed(2));
  const overShort = Number(
    (totalCashOnHand - (Number(currentRegister.cashPerRegister) || 0)).toFixed(2)
  );
  const isPositive = overShort > 0;
  const isNegative = overShort < 0;

  function handleBillQty(billId, newQty) {
    const updated = (currentRegister.bills || []).map((b) =>
      b.id === billId ? { ...b, qty: newQty } : b
    );
    onUpdateRegister(activeRegisterKey, { bills: updated });
  }

  function handleCoinQty(coinId, newQty) {
    const updated = (currentRegister.coins || []).map((c) =>
      c.id === coinId ? { ...c, qty: newQty } : c
    );
    onUpdateRegister(activeRegisterKey, { coins: updated });
  }

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Register Details</Text>
        <Text style={styles.sectionSubtitle}>
          Physical cash count and drawer reconciliation by station
        </Text>
      </View>

      {/* Station Switcher: FRONT LEFT | FRONT RIGHT | DRIVE THRU */}
      <View style={styles.stationBar}>
        {REGISTER_KEYS.map((key) => {
          const selected = key === activeRegisterKey;
          const isDriveThru = key === 'drive-thru';
          const hasError = Boolean(requireCashier && cashierErrors?.[key]);
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              onPress={() => onRegisterKeyChange(key)}
              style={[styles.stationTab, selected && styles.stationTabActive]}
            >
              <Ionicons
                name={isDriveThru ? 'car-outline' : 'desktop-outline'}
                size={14}
                color={selected ? colors.primary : colors.textSecondary}
              />
              <Text
                style={[styles.stationLabel, selected && styles.stationLabelActive]}
                numberOfLines={1}
              >
                {REGISTER_LABELS[key]}
              </Text>
              {hasError ? <View style={styles.stationErrorDot} /> : null}
            </Pressable>
          );
        })}
      </View>

      {/* Cashier Name Selector */}
      <AppCard style={styles.card}>
        <Text style={styles.fieldCaption}>
          Cashier ({currentRegister.name}){requireCashier ? ' *' : ''}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (!requireCashier) {
              Alert.alert(
                'Cashier Disabled',
                'Cashier name entry is disabled for this store by Admin.'
              );
              return;
            }
            setCashierModalOpen(true);
          }}
          style={({ pressed }) => [
            styles.cashierBtn,
            Boolean(currentCashierError) && styles.cashierBtnError,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.cashierLeft}>
            <Ionicons name="person-outline" size={17} color={colors.primary} />
            <Text
              style={[
                styles.cashierText,
                !currentRegister.cashier && styles.cashierPlaceholder,
              ]}
              numberOfLines={1}
            >
              {currentRegister.cashier || `Select or type cashier for ${currentRegister.name}`}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
        </Pressable>
        {currentCashierError ? (
          <Text style={styles.cashierErrorText}>{currentCashierError}</Text>
        ) : null}
      </AppCard>

      {/* Bills Quantity Card */}
      <AppCard style={styles.tableCard}>
        <View style={styles.tableHeader}>
          <Text style={styles.tableTitle}>Bills Quantity</Text>
          <Text style={styles.tableCode}>{currentRegister.code}</Text>
        </View>
        <View style={styles.tableBody}>
          {(currentRegister.bills || []).map((bill) => (
            <ShiftDenomInputRow
              key={bill.id}
              label={bill.label}
              qty={bill.qty}
              subtotal={(Number(bill.denom) || 0) * (Number(bill.qty) || 0)}
              onChangeQty={(qty) => handleBillQty(bill.id, qty)}
            />
          ))}
        </View>
        <View style={styles.tableFooter}>
          <Text style={styles.tableFooterLabel}>Total Bills</Text>
          <Text style={styles.tableFooterValue}>{formatCurrency(totalBills)}</Text>
        </View>
      </AppCard>

      {/* Coins Quantity Card */}
      <AppCard style={styles.tableCard}>
        <View style={styles.tableHeader}>
          <Text style={styles.tableTitle}>Coins Quantity</Text>
          <Text style={styles.tableCode}>{currentRegister.code}</Text>
        </View>
        <View style={styles.tableBody}>
          {(currentRegister.coins || []).map((coin) => (
            <ShiftDenomInputRow
              key={coin.id}
              label={coin.label}
              qty={coin.qty}
              subtotal={(Number(coin.denom) || 0) * (Number(coin.qty) || 0)}
              onChangeQty={(qty) => handleCoinQty(coin.id, qty)}
            />
          ))}
        </View>
        <View style={styles.tableFooter}>
          <Text style={styles.tableFooterLabel}>Total Coins</Text>
          <Text style={styles.tableFooterValue}>{formatCurrency(totalCoins)}</Text>
        </View>
      </AppCard>

      {/* Cash On Hand Summary Banner */}
      <View style={styles.cashBanner}>
        <View style={styles.cashBannerLeft}>
          <Text style={styles.cashBannerTitle}>{currentRegister.name} cash on hand</Text>
          <Text style={styles.cashBannerBreakdown}>
            {formatCurrency(totalBills)} bills + {formatCurrency(totalCoins)} coins
          </Text>
        </View>
        <Text style={styles.cashBannerTotal}>{formatCurrency(totalCashOnHand)}</Text>
      </View>

      {/* Current Register Reconciliation Card */}
      <AppCard style={styles.card}>
        <View style={styles.reconHeader}>
          <Text style={styles.tableTitle}>Current register - {currentRegister.name}</Text>
          <Text style={styles.usdTag}>Amounts in USD</Text>
        </View>

        <View style={styles.reconGrid}>
          <DecimalAmountField
            key={`${activeRegisterKey}-cpr`}
            label="Cash per register"
            helper="Cash reported by the POS"
            value={currentRegister.cashPerRegister || 0}
            onChange={(val) => onUpdateRegister(activeRegisterKey, { cashPerRegister: val })}
          />
          <DecimalAmountField
            key={`${activeRegisterKey}-ecc`}
            label="External credit card"
            helper="Non-cash · Tracked separately"
            value={currentRegister.externalCreditCard || 0}
            onChange={(val) => onUpdateRegister(activeRegisterKey, { externalCreditCard: val })}
          />
          <DecimalAmountField
            key={`${activeRegisterKey}-ref`}
            label="Refund"
            helper="Tracked separately"
            value={currentRegister.refund || 0}
            onChange={(val) => onUpdateRegister(activeRegisterKey, { refund: val })}
          />

          <View style={styles.reconField}>
            <Text style={styles.reconLabel}>Cash over/short</Text>
            <View
              style={[
                styles.overShortBox,
                isNegative && styles.overShortNeg,
                isPositive && styles.overShortPos,
              ]}
            >
              <Text
                style={[
                  styles.overShortVal,
                  isNegative && { color: colors.dangerAccent },
                  isPositive && { color: colors.successAccent },
                ]}
              >
                {formatSignedCurrency(overShort)}
              </Text>
            </View>
            <Text style={styles.reconHelper}>Cash on hand - POS cash</Text>
          </View>
        </View>
      </AppCard>

      <SelectModal
        visible={requireCashier && cashierModalOpen}
        onClose={() => setCashierModalOpen(false)}
        title={`Select Cashier (${currentRegister.name})`}
        options={cashierOptions.map((c) => ({
          value: c.name,
          label: c.name,
          subtitle: c.terminalId || c.storeName,
        }))}
        selectedValue={currentRegister.cashier}
        onSelect={(val) => {
          if (!requireCashier) return;
          onUpdateRegister(activeRegisterKey, { cashier: val });
        }}
        searchable
        allowCustom
        searchPlaceholder="Search or type cashier name..."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  sectionHeader: {
    marginBottom: 2,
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
  stationBar: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    padding: 4,
    borderRadius: radii.md,
    gap: 4,
  },
  stationTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: spacing.xs,
    paddingHorizontal: 6,
    borderRadius: radii.sm,
  },
  stationTabActive: {
    backgroundColor: colors.surface,
  },
  stationLabel: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
  },
  stationLabelActive: {
    color: colors.primary,
  },
  stationErrorDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.dangerAccent,
  },
  card: {
    padding: spacing.sm,
    gap: spacing.xs,
  },
  fieldCaption: {
    fontSize: 11,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  cashierBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 42,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cashierBtnError: {
    borderColor: colors.dangerAccent,
  },
  cashierErrorText: {
    fontSize: 11,
    fontWeight: typography.weights.semibold,
    color: colors.dangerAccent,
  },
  cashierLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  cashierText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  cashierPlaceholder: {
    color: colors.textMuted,
    fontWeight: typography.weights.regular,
  },
  tableCard: {
    padding: 0,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  tableCode: {
    fontSize: 11,
    fontWeight: typography.weights.bold,
    color: colors.primary,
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
  cashBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    borderRadius: radii.md,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  cashBannerLeft: {
    flex: 1,
  },
  cashBannerTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.primaryDark,
  },
  cashBannerBreakdown: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cashBannerTotal: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.primary,
  },
  reconHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  usdTag: {
    fontSize: 11,
    color: colors.textMuted,
  },
  reconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  reconField: {
    width: '48.5%',
    gap: 4,
  },
  reconLabel: {
    fontSize: 11,
    fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  currencyInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xs,
  },
  currencyPrefix: {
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
  reconHelper: {
    fontSize: 10,
    color: colors.textMuted,
  },
  overShortBox: {
    height: 40,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  overShortPos: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successAccent,
  },
  overShortNeg: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerAccent,
  },
  overShortVal: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.85,
  },
});
