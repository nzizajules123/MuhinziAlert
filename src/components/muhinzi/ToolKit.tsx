/** Small building blocks shared by the farm-tool screens (diary, market, calculator, …). */
import { useRouter } from 'expo-router';
import { ArrowLeft, CloudOff, X } from 'lucide-react-native';
import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';

import { Radius, Spacing } from '@/constants/colors';
import { fill, tt } from '@/constants/toolsText';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';
import { useOnline } from '@/services/connectivity';
import { useQueue } from '@/services/offlineQueue';

export function ScreenHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { profile } = useApp();
  return (
    <View style={styles.header}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={tt(profile.language).back}>
        <ArrowLeft size={20} color={Colors.textPrimary} strokeWidth={2.3} />
      </Pressable>
      <View style={styles.flex}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
        {!!subtitle && (
          <Text style={styles.headerSub} numberOfLines={2}>
            {subtitle}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}

/** "You're offline" strip; also says how many chat messages are waiting to send. */
export function OfflineBanner() {
  const Colors = useColors();
  const styles = useStyles();
  const online = useOnline();
  const queue = useQueue();
  const { profile } = useApp();
  const text = tt(profile.language);
  if (online) return null;
  return (
    <View style={styles.offline} accessibilityRole="alert">
      <CloudOff size={16} color={Colors.warning} strokeWidth={2.3} />
      <Text style={styles.offlineText}>
        {text.offlineBanner}
        {queue.length > 0 ? ` ${fill(text.waitingToSend, { n: queue.length })}.` : ''}
      </Text>
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
}) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}>
      {icon}
      <Text style={[styles.chipText, selected && styles.chipTextOn]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
      {children}
    </ScrollView>
  );
}

export function Field({ label, error, ...input }: TextInputProps & { label: string; error?: string | null }) {
  const Colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput placeholderTextColor={Colors.textMuted} {...input} style={[styles.input, !!error && styles.inputError, input.style]} />
      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled,
  compact,
}: {
  label: string;
  onPress: () => void;
  icon?: React.ReactNode;
  variant?: 'primary' | 'soft' | 'danger';
  disabled?: boolean;
  compact?: boolean;
}) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        variant === 'soft' && styles.buttonSoft,
        variant === 'danger' && styles.buttonDanger,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button">
      {icon}
      <Text
        style={[
          styles.buttonText,
          variant === 'soft' && styles.buttonTextSoft,
          variant === 'danger' && styles.buttonTextDanger,
        ]}
        numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Bottom sheet with a title, used for the add/edit forms. */
export function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const Colors = useColors();
  const styles = useStyles();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{title}</Text>
              <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn} accessibilityLabel="Close">
                <X size={18} color={Colors.textSecondary} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function EmptyState({ icon, text, action }: { icon: React.ReactNode; text: string; action?: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.empty}>
      {icon}
      <Text style={styles.emptyText}>{text}</Text>
      {action}
    </View>
  );
}

/** Parses "12,500" / "12 500" / "2.5" into a number (NaN when empty or invalid). */
export function parseAmount(text: string): number {
  const cleaned = text.replace(/[\s,]/g, '').replace(/rwf/i, '');
  return cleaned ? Number(cleaned) : NaN;
}

export const useToolStyles = makeStyles((Colors) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: Colors.background },
    scroll: { paddingHorizontal: Spacing.screen, paddingBottom: 60, gap: Spacing.lg },
    flex: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    h2: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
    h3: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary },
    body: { fontSize: 14, lineHeight: 20, color: Colors.textPrimary },
    muted: { fontSize: 13, lineHeight: 18, color: Colors.textSecondary },
    small: { fontSize: 12, color: Colors.textMuted },
    big: { fontSize: 26, fontWeight: '800', color: Colors.textPrimary },
    divider: { height: 1, backgroundColor: Colors.divider },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  })
);

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressed: { opacity: 0.8 },
    disabled: { opacity: 0.45 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      paddingHorizontal: Spacing.screen,
      paddingTop: Spacing.sm,
      paddingBottom: Spacing.md,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: Colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: Colors.divider,
    },
    headerTitle: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -0.3 },
    headerSub: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
    offline: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginHorizontal: Spacing.screen,
      marginBottom: Spacing.sm,
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: Radius.md,
      backgroundColor: Colors.warningSoft,
    },
    offlineText: { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
    chipRow: { gap: 8, paddingRight: 8 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: Radius.pill,
      backgroundColor: Colors.card,
      borderWidth: 1.5,
      borderColor: Colors.border,
    },
    chipOn: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    chipText: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
    chipTextOn: { color: Colors.textWhite },
    field: { gap: 6 },
    fieldLabel: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
    input: {
      borderWidth: 1.5,
      borderColor: Colors.border,
      borderRadius: Radius.md,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 16,
      color: Colors.textPrimary,
      backgroundColor: Colors.cardSubtle,
    },
    inputError: { borderColor: Colors.danger },
    errorText: { fontSize: 12, color: Colors.danger, fontWeight: '600' },
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: Colors.primary,
      borderRadius: Radius.md,
      paddingVertical: 14,
      paddingHorizontal: 16,
    },
    buttonCompact: { paddingVertical: 10, paddingHorizontal: 12 },
    buttonSoft: { backgroundColor: Colors.mintSoft },
    buttonDanger: { backgroundColor: Colors.dangerSoft },
    buttonText: { color: Colors.textWhite, fontSize: 15, fontWeight: '800' },
    buttonTextSoft: { color: Colors.primary },
    buttonTextDanger: { color: Colors.danger },
    backdrop: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
    sheet: {
      maxHeight: '88%',
      backgroundColor: Colors.card,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingTop: Spacing.md,
    },
    handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: Colors.border },
    sheetHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.xl,
      paddingTop: Spacing.md,
      paddingBottom: Spacing.sm,
    },
    sheetTitle: { flex: 1, fontSize: 19, fontWeight: '800', color: Colors.textPrimary },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: Colors.pillBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sheetBody: { paddingHorizontal: Spacing.xl, paddingBottom: 34, gap: Spacing.md },
    empty: { alignItems: 'center', gap: 10, paddingVertical: 28, paddingHorizontal: 12 },
    emptyText: { fontSize: 14, lineHeight: 20, color: Colors.textSecondary, textAlign: 'center' },
  })
);
