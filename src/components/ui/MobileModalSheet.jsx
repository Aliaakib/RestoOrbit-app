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
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

/**
 * Shared professional mobile bottom-sheet modal container.
 * Uses explicit window-dimension heights (safe on Yoga/Fabric iOS & Android),
 * supports `onBackPress` + `scrollable={false}` for seamless in-sheet picker views
 * without ever stacking native <Modal>s on iOS.
 */
export function MobileModalSheet({
  visible,
  onClose,
  onBackPress = null,
  title,
  subtitle,
  children,
  scrollable = true,
  primaryLabel = 'Save',
  onPrimaryPress,
  primaryTone = 'primary', // 'primary' | 'danger' | 'warning'
  primaryDisabled = false,
  cancelLabel = 'Cancel',
  loading = false,
}) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const topClearance = Math.max(insets.top, spacing.md) + spacing.sm;
  const sheetMaxHeight = Math.max(320, Math.round(windowHeight - topClearance));
  const listModeHeight = Math.max(320, Math.round((windowHeight - topClearance) * 0.78));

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
      onRequestClose={loading ? undefined : onBackPress || onClose}
    >
      <KeyboardAvoidingView
        style={[styles.overlay, { paddingTop: topClearance }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={styles.backdrop}
          onPress={loading ? undefined : onClose}
          accessibilityLabel="Close modal"
        />

        <View style={[styles.sheet, { maxHeight: sheetMaxHeight }]}>
          {/* Header */}
          <View style={styles.header}>
            {onBackPress ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                onPress={onBackPress}
                style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
              >
                <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
              </Pressable>
            ) : null}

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

          {/* Body: Scrollable Form OR Flex List Container */}
          {scrollable ? (
            <ScrollView
              style={styles.body}
              contentContainerStyle={styles.bodyContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          ) : (
            <View
              style={[
                styles.nonScrollBody,
                {
                  height: listModeHeight,
                  paddingBottom: Math.max(insets.bottom, spacing.md),
                },
              ]}
            >
              {children}
            </View>
          )}

          {/* Sticky Footer */}
          {onPrimaryPress ? (
            <View
              style={[
                styles.footer,
                { paddingBottom: Math.max(insets.bottom, spacing.md) },
              ]}
            >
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.regular,
    color: colors.textSecondary,
    marginTop: 2,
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
  nonScrollBody: {
    width: '100%',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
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
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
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
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textInverse,
  },
  btnDisabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.82,
  },
});
