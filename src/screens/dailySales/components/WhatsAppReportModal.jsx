import { Ionicons } from '@expo/vector-icons';
import { Linking, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

/**
 * WhatsApp Shift Summary Modal mirroring DailyShiftRecordsTable.jsx WhatsApp dialog.
 */
export function WhatsAppReportModal({ visible, onClose, data }) {
  const messageText = data?.messageText || '';
  const encodedUrl =
    data?.encodedUrl || `https://api.whatsapp.com/send?text=${encodeURIComponent(messageText)}`;

  async function handleShareText() {
    if (!messageText) return;
    try {
      await Share.share({ message: messageText });
    } catch {
      // ignore user cancel
    }
  }

  async function handleOpenWhatsApp() {
    try {
      const canOpen = await Linking.canOpenURL(encodedUrl);
      if (canOpen) {
        await Linking.openURL(encodedUrl);
      } else {
        await Share.share({ message: messageText });
      }
    } catch {
      await handleShareText();
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.waIconBox}>
                <Ionicons name="logo-whatsapp" size={20} color={colors.successAccent} />
              </View>
              <View>
                <Text style={styles.title}>WhatsApp Shift Report</Text>
                <Text style={styles.subtitle}>Formatted daily closing summary</Text>
              </View>
            </View>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView style={styles.previewScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.previewBox}>
              <Text selectable style={styles.previewText}>
                {messageText}
              </Text>
            </View>
          </ScrollView>

          <View style={styles.actions}>
            <AppButton
              label="Share / Copy"
              variant="outline"
              onPress={handleShareText}
              style={styles.actionBtn}
            />
            <AppButton
              label="Send WhatsApp"
              onPress={handleOpenWhatsApp}
              style={[styles.actionBtn, styles.waBtn]}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(19, 25, 32, 0.5)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  waIconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
  previewScroll: {
    maxHeight: 340,
    marginBottom: spacing.md,
  },
  previewBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  previewText: {
    fontSize: typography.sizes.sm,
    color: colors.textPrimary,
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    minHeight: 44,
  },
  waBtn: {
    backgroundColor: colors.successAccent,
    borderColor: colors.successAccent,
  },
});
