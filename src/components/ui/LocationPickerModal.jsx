import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { radii, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

/**
 * Reusable searchable list body for Countries, States, and Cities.
 * Used inside both standalone LocationPickerModal and in-sheet MobileModalSheet picker mode.
 */
export function LocationPickerBody({
  items = [],
  loading = false,
  selectedValue = '',
  onSelect,
  onDone,
  allowCustom = true,
  customPlaceholder = 'Search or type manually...',
}) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const label = typeof item === 'string' ? item : item.name || item.label || '';
      const code = typeof item === 'object' ? item.iso2 || item.code || '' : '';
      return label.toLowerCase().includes(q) || code.toLowerCase().includes(q);
    });
  }, [items, search]);

  const handleUseCustom = () => {
    const trimmed = search.trim();
    if (!trimmed) return;
    onSelect({ name: trimmed, code: '', iso2: '' });
    setSearch('');
    onDone?.();
  };

  return (
    <View style={styles.bodyRoot}>
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={allowCustom ? customPlaceholder : 'Search...'}
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          autoCorrect={false}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {allowCustom && search.trim() && !loading ? (
        <Pressable
          onPress={handleUseCustom}
          style={({ pressed }) => [styles.customTopBtn, pressed && styles.pressed]}
        >
          <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
          <Text style={styles.customBtnText}>Use &ldquo;{search.trim()}&rdquo;</Text>
        </Pressable>
      ) : null}

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.mutedText}>Loading options...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, idx) =>
            `${typeof item === 'string' ? item : item.iso2 || item.code || item.name || 'loc'}-${idx}`
          }
          keyboardShouldPersistTaps="handled"
          initialNumToRender={20}
          maxToRenderPerBatch={25}
          windowSize={7}
          style={styles.list}
          renderItem={({ item }) => {
            const name = typeof item === 'string' ? item : item.name || item.label || '';
            const code = typeof item === 'object' ? item.iso2 || item.code || '' : '';
            const isSelected =
              selectedValue && name.toLowerCase() === String(selectedValue).toLowerCase();

            return (
              <Pressable
                onPress={() => {
                  onSelect(typeof item === 'string' ? { name: item } : item);
                  setSearch('');
                  onDone?.();
                }}
                style={({ pressed }) => [
                  styles.optionRow,
                  isSelected && styles.optionRowSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                  {name}
                  {code ? ` (${code})` : ''}
                </Text>
                {isSelected ? (
                  <Ionicons name="checkmark-circle" size={19} color={colors.primary} />
                ) : null}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.centerBox}>
              <Text style={styles.mutedText}>No matching locations found.</Text>
              {allowCustom && search.trim() ? (
                <Pressable onPress={handleUseCustom} style={styles.customBtn}>
                  <Text style={styles.customBtnText}>Use &ldquo;{search.trim()}&rdquo;</Text>
                </Pressable>
              ) : null}
            </View>
          }
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
}

/**
 * Standalone bottom-sheet modal for selecting Countries, States, and Cities
 * (used on top-level screens like RegisterScreen).
 */
export function LocationPickerModal({
  visible,
  title,
  items = [],
  loading = false,
  selectedValue = '',
  onSelect,
  onClose,
  allowCustom = true,
  customPlaceholder = 'Search or type manually...',
}) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const sheetHeight = Math.max(320, Math.round(windowHeight * 0.74));

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[styles.container, { paddingTop: Math.max(insets.top, spacing.md) }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close location picker"
        />
        <View
          style={[
            styles.sheet,
            {
              height: sheetHeight,
              paddingBottom: Math.max(insets.bottom, spacing.md),
            },
          ]}
        >
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <LocationPickerBody
            items={items}
            loading={loading}
            selectedValue={selectedValue}
            onSelect={onSelect}
            onDone={onClose}
            allowCustom={allowCustom}
            customPlaceholder={customPlaceholder}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bodyRoot: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingTop: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.sm,
    height: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.textPrimary,
  },
  customTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginHorizontal: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    backgroundColor: colors.primarySoft,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  optionRowSelected: {
    backgroundColor: colors.primarySoft,
  },
  optionText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium,
  },
  optionTextSelected: {
    color: colors.primaryDark,
    fontWeight: typography.weights.bold,
  },
  centerBox: {
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  mutedText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  customBtn: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    backgroundColor: colors.primarySoft,
  },
  customBtnText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.primary,
  },
  pressed: { opacity: 0.75 },
});
