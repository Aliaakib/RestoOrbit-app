import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

/**
 * Clean iOS/Android-style bottom Action Sheet for card actions.
 * Defers action execution until the modal finishes dismissing on iOS so follow-up
 * modals (Edit, Permissions, Delete, etc.) always present cleanly without UIKit collisions.
 */
export function ActionMenuSheet({ visible, onClose, title, subtitle, actions = [] }) {
  const pendingActionRef = useRef(null);
  const fallbackTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const flushPendingAction = () => {
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    const fn = pendingActionRef.current;
    pendingActionRef.current = null;
    if (typeof fn === 'function') {
      fn();
    }
  };

  const handleActionPress = (actionCallback) => {
    pendingActionRef.current = actionCallback || null;
    onClose?.();
    if (Platform.OS === 'ios') {
      // Fallback in case onDismiss doesn't fire on fast close.
      fallbackTimerRef.current = setTimeout(flushPendingAction, 380);
    } else {
      fallbackTimerRef.current = setTimeout(flushPendingAction, 90);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
      onDismiss={flushPendingAction}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.list}>
            {actions.map((act, idx) => {
              const isDanger = act.tone === 'danger';
              const iconColor =
                act.color ||
                (isDanger
                  ? colors.danger
                  : act.tone === 'warning'
                    ? colors.warningDark
                    : act.tone === 'success'
                      ? colors.successAccent
                      : colors.primary);
              const iconBg =
                isDanger
                  ? colors.dangerSoft
                  : act.tone === 'warning'
                    ? colors.warningSoft
                    : act.tone === 'success'
                      ? colors.successSoft
                      : colors.primarySoft;

              return (
                <Pressable
                  key={act.key || act.label}
                  accessibilityRole="button"
                  onPress={() => handleActionPress(act.onPress)}
                  style={({ pressed }) => [
                    styles.row,
                    idx === actions.length - 1 && styles.rowLast,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
                    <Ionicons name={act.icon} size={18} color={iconColor} />
                  </View>
                  <View style={styles.rowTextWrap}>
                    <Text style={[styles.rowLabel, isDanger && styles.rowLabelDanger]}>
                      {act.label}
                    </Text>
                    {act.description ? (
                      <Text style={styles.rowDesc} numberOfLines={1}>
                        {act.description}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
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
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 14,
  },
  handle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: radii.full,
    backgroundColor: colors.border,
    marginTop: spacing.xs,
    marginBottom: spacing.xxs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowPressed: {
    opacity: 0.72,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextWrap: {
    flex: 1,
  },
  rowLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  rowLabelDanger: {
    color: colors.danger,
  },
  rowDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  pressed: {
    opacity: 0.75,
  },
});
