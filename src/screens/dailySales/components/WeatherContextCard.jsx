import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { AppCard } from '@/components/ui/AppCard';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

/**
 * Daily Context Card mirroring WeatherCard.jsx:
 * - Single date + saved shift context -> shows Weather Conditions and Event.
 * - Multi-date range or unsaved date -> displays '-' with helper caption.
 */
export function WeatherContextCard({ weather = '-', event = '-', isSingleDate = false }) {
  const hasWeather = Boolean(isSingleDate && weather && weather !== '-');
  const hasEvent = Boolean(isSingleDate && event && event !== '-');

  let tempDisplay = '-';
  let condDisplay = '';
  if (hasWeather) {
    if (weather.includes('·')) {
      const parts = weather.split('·');
      tempDisplay = parts[0]?.trim() || weather;
      condDisplay = parts.slice(1).join('·').trim();
    } else {
      tempDisplay = weather;
    }
  }

  return (
    <AppCard style={styles.card}>
      {/* Weather Section */}
      <View style={styles.section}>
        <Text style={styles.overline}>WEATHER CONDITIONS</Text>
        {hasWeather ? (
          <View style={styles.contextRow}>
            <View style={styles.iconBox}>
              <Ionicons name="partly-sunny" size={22} color={colors.primary} />
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.mainVal}>{tempDisplay}</Text>
              {condDisplay ? <Text style={styles.subVal}>{condDisplay}</Text> : null}
            </View>
          </View>
        ) : (
          <View style={styles.emptyRow}>
            <Text style={styles.dash}>-</Text>
            <Text style={styles.emptyHint}>(Not recorded or date range selected)</Text>
          </View>
        )}
      </View>

      <View style={styles.divider} />

      {/* Event Section */}
      <View style={styles.section}>
        <Text style={styles.overline}>EVENT</Text>
        {hasEvent ? (
          <View style={styles.contextRow}>
            <View style={styles.iconBox}>
              <Ionicons name="musical-notes" size={20} color={colors.primary} />
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.eventTitle}>{event}</Text>
              <View style={styles.scheduledRow}>
                <Ionicons name="time-outline" size={13} color={colors.textMuted} />
                <Text style={styles.scheduledText}>Active Shift Scheduled Service</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.emptyRow}>
            <Text style={styles.dash}>-</Text>
            <Text style={styles.emptyHint}>(No event recorded or date range selected)</Text>
          </View>
        )}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceMuted,
    padding: spacing.sm,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  section: {
    gap: spacing.xs,
  },
  overline: {
    fontSize: 10,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.9,
    color: colors.primary,
  },
  contextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radii.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
  },
  mainVal: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  subVal: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  eventTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  scheduledRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  scheduledText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 4,
  },
  dash: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
  },
  emptyHint: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
});
