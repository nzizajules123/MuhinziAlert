import React from 'react';
import {
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

import { Palette, Radius, Shadows, Spacing, Type } from '@/constants/colors';
import { makeStyles, useColors } from '@/context/ThemeContext';

export type Tone = 'good' | 'warn' | 'danger' | 'info' | 'neutral';

export function toneColors(Colors: Palette): Record<Tone, { fg: string; bg: string }> {
  return {
    good: { fg: Colors.success, bg: Colors.successSoft },
    warn: { fg: Colors.warning, bg: Colors.warningSoft },
    danger: { fg: Colors.danger, bg: Colors.dangerSoft },
    info: { fg: Colors.info, bg: Colors.infoSoft },
    neutral: { fg: Colors.textSecondary, bg: Colors.pillBg },
  };
}

/** Tone colors for the current light/dark theme. */
export function useToneColors() {
  return toneColors(useColors());
}

/** White rounded surface with a soft shadow. */
export function Card({
  children,
  style,
  padded = true,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  const styles = useStyles();
  return <View style={[styles.card, padded && styles.cardPadded, style]}>{children}</View>;
}

/** Section title with optional trailing action/meta. */
export function SectionHeader({
  title,
  meta,
  onPressMeta,
}: {
  title: string;
  meta?: string;
  onPressMeta?: () => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {meta ? (
        onPressMeta ? (
          <Pressable onPress={onPressMeta} hitSlop={10}>
            <Text style={[styles.sectionMeta, styles.sectionMetaLink]}>{meta}</Text>
          </Pressable>
        ) : (
          <Text style={styles.sectionMeta}>{meta}</Text>
        )
      ) : null}
    </View>
  );
}

/** Rounded tinted square holding an icon. */
export function IconBadge({
  children,
  tone = 'neutral',
  size = 40,
  bg,
}: {
  children: React.ReactNode;
  tone?: Tone;
  size?: number;
  bg?: string;
}) {
  const Colors = useColors();
  const styles = useStyles();
  return (
    <View
      style={[
        styles.iconBadge,
        {
          width: size,
          height: size,
          borderRadius: size * 0.32,
          backgroundColor: bg ?? toneColors(Colors)[tone].bg,
        },
      ]}>
      {children}
    </View>
  );
}

/** Small rounded label. */
export function Pill({
  label,
  tone = 'neutral',
  style,
}: {
  label: string;
  tone?: Tone;
  style?: StyleProp<ViewStyle>;
}) {
  const Colors = useColors();
  const styles = useStyles();
  const c = toneColors(Colors)[tone];
  return (
    <View style={[styles.pill, { backgroundColor: c.bg }, style]}>
      <View style={[styles.pillDot, { backgroundColor: c.fg }]} />
      <Text style={[styles.pillText, { color: c.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Horizontal progress bar (0..100). */
export function ProgressBar({
  value,
  color,
  track,
  height = 8,
}: {
  value: number;
  color?: string;
  track?: string;
  height?: number;
}) {
  const Colors = useColors();
  const styles = useStyles();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View style={[styles.track, { height, borderRadius: height, backgroundColor: track ?? Colors.pillBg }]}>
      <View
        style={{ width: `${pct}%`, height, borderRadius: height, backgroundColor: color ?? Colors.primary }}
      />
    </View>
  );
}

/** Compact metric tile: icon, label, value, optional tone. */
export function StatTile({
  icon,
  label,
  value,
  tone = 'neutral',
  style,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: Tone;
  style?: StyleProp<ViewStyle>;
}) {
  const Colors = useColors();
  const styles = useStyles();
  return (
    <View style={[styles.card, styles.statTile, style]}>
      <IconBadge tone={tone} size={36}>
        {icon}
      </IconBadge>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
      <Text style={[styles.statValue, { color: tone === 'neutral' ? Colors.textPrimary : toneColors(Colors)[tone].fg }]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

/** Pressable that gently scales down while pressed. */
export function ScalePressable({
  style,
  children,
  ...rest
}: PressableProps & { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <Pressable
      {...rest}
      style={({ pressed }) => [style, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    ...Shadows.md,
  },
  cardPadded: {
    padding: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
  sectionTitle: {
    ...Type.h2,
    color: Colors.textPrimary,
  },
  sectionMeta: {
    ...Type.small,
    color: Colors.textMuted,
  },
  sectionMetaLink: {
    color: Colors.primary,
    fontWeight: '700',
  },
  iconBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  statTile: {
    flex: 1,
    padding: 14,
    gap: 6,
    minHeight: 118,
  },
  statLabel: {
    ...Type.small,
    color: Colors.textMuted,
    marginTop: 4,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 19,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.97 }],
  },
})
);
