import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Shadows } from '@/constants/colors';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';

export function AiFab() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { toggleNotchVisible } = useApp();

  return (
    <Pressable
      onPress={() => router.push('/advisor')}
      onLongPress={toggleNotchVisible}
      style={({ pressed }) => [styles.wrapper, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel="Open AI Farm Advisor">
      <LinearGradient
        colors={[Colors.aiGreen, Colors.aiTeal, Colors.aiBlue]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.circle}>
        <Sparkles size={26} color={Colors.textWhite} strokeWidth={2.2} />
      </LinearGradient>
    </Pressable>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
  wrapper: {
    position: 'absolute',
    right: 18,
    bottom: 96,
    zIndex: 20,
    borderRadius: 30,
  },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.65)',
    ...Shadows.colored('rgba(15, 107, 122, 0.4)'),
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
})
);
