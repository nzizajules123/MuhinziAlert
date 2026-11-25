import { Tabs } from 'expo-router';
import { BellRing, CalendarDays, Home, Leaf, LucideIcon, Settings } from 'lucide-react-native';
import React from 'react';
import { ColorValue, StyleSheet, View } from 'react-native';

import { Radius, Shadows } from '@/constants/colors';
import { t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';
import { makeStyles, useColors } from '@/context/ThemeContext';

function tabIcon(Icon: LucideIcon) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const Colors = useColors();
    const styles = useStyles();
    return (
      <View style={[styles.iconWrap, focused && styles.activeBar]}>
        <Icon
          size={21}
          color={String(color)}
          strokeWidth={focused ? 2.4 : 2}
          fill={focused ? Colors.mint : 'transparent'}
        />
      </View>
    );
  }
  return TabIcon;
}

const HomeIcon = tabIcon(Home);
const CropsIcon = tabIcon(Leaf);
const CalendarIcon = tabIcon(CalendarDays);
const AlertsIcon = tabIcon(BellRing);
const SettingsIcon = tabIcon(Settings);

export default function TabsLayout() {
  const Colors = useColors();
  const styles = useStyles();
  const { profile, unseenAlertCount, dueTaskCount } = useApp();
  const dict = t(profile.language);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        tabBarBadgeStyle: styles.badge,
      }}>
      <Tabs.Screen name="index" options={{ title: dict.tabHome, tabBarIcon: HomeIcon }} />
      <Tabs.Screen name="crops" options={{ title: dict.tabCrops, tabBarIcon: CropsIcon }} />
      <Tabs.Screen
        name="calendar"
        options={{
          title: dict.tabCalendar,
          tabBarIcon: CalendarIcon,
          tabBarBadge: dueTaskCount > 0 ? dueTaskCount : undefined,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: dict.tabAlerts,
          tabBarIcon: AlertsIcon,
          tabBarBadge: unseenAlertCount > 0 ? unseenAlertCount : undefined,
        }}
      />
      <Tabs.Screen name="settings" options={{ title: dict.tabSettings, tabBarIcon: SettingsIcon }} />
    </Tabs>
  );
}

const useStyles = makeStyles((Colors) =>
  StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: Colors.card,
    borderTopWidth: 0,
    borderRadius: Radius.xl,
    height: 70,
    paddingBottom: 10,
    paddingTop: 8,
    ...Shadows.lg,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '800',
    marginTop: 2,
  },
  iconWrap: {
    width: 46,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBar: {
    backgroundColor: Colors.mintSoft,
  },
  badge: {
    backgroundColor: Colors.danger,
    color: Colors.textWhite,
    fontSize: 10,
    fontWeight: '800',
  },
})
);
