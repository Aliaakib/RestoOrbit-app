import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

/**
 * Shared professional mobile bottom-sheet / card modal container.
 * Provides consistent header, keyboard-aware scrollable body, and sticky footer actions.
 */
export function MobileModalSheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  primaryLabel = 'Save',
  onPrimaryPress,
  primaryTone = 'primary', // 'primary' | 'danger' | 'warning'
  primaryDisabled = false,
  cancelLabel = 'Cancel',
  loading = false,
  maxHeight = '88%',
}) {
  const primaryBg =
    primaryTone === 'danger'
      ? colors.danger
      : primaryTone === 'warning'
        ? colors.warning
        : colors.primary;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={loading ? undefined : onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={styles.backdrop}
          onPress={loading ? undefined : onClose}
          accessibilityLabel="Close modal"
        />

        <View style={[styles.sheet, { maxHeight }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={styles.subtitle} numberOfLines={2}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              disabled={loading}
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Scrollable Body */}
          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>

          {/* Sticky Footer */}
          {onPrimaryPress ? (
            <View style={styles.footer}>
              <Pressable
                accessibilityRole="button"
                disabled={loading}
                onPress={onClose}
                style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
              >
                <Text style={styles.cancelText}>{cancelLabel}</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={loading || primaryDisabled}
                onPress={onPrimaryPress}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: primaryBg },
                  (loading || primaryDisabled) && styles.btnDisabled,
                  pressed && !loading && styles.pressed,
                ]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={colors.textInverse} />
                ) : (
                  <Text style={styles.primaryText}>{primaryLabel}</Text>
                )}
              </Pressable>
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: typography.sizes.lg, fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.sizes.xs, fontWeight: typography.weights.regular,
    color: colors.textSecondary,
    marginTop: 3,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  cancelBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    minWidth: 96,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold,
    color: colors.textSecondary,
  },
  primaryBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
    borderRadius: radii.md,
    minWidth: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold,
    color: colors.textInverse,
  },
  btnDisabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.82,
  },
});
