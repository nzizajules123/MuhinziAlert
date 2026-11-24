import { Tabs } from 'expo-router';
import { BellRing, Home, Leaf } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { t } from '@/constants/i18n';
import { useApp } from '@/context/AppContext';

export default function TabsLayout() {
  const { profile } = useApp();
  const dict = t(profile.language);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: dict.tabHome,
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.iconWrap, focused && styles.activeBar]}>
              <Home
                size={22}
                color={color}
                strokeWidth={focused ? 2.4 : 2}
                fill={focused ? color : 'transparent'}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="crops"
        options={{
          title: dict.tabCrops,
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.iconWrap, focused && styles.activeBar]}>
              <Leaf
                size={22}
                color={color}
                strokeWidth={focused ? 2.4 : 2}
                fill={focused ? color : 'transparent'}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: dict.tabAlerts,
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.iconWrap, focused && styles.activeBar]}>
              <BellRing
                size={22}
                color={color}
                strokeWidth={focused ? 2.4 : 2}
                fill={focused ? color : 'transparent'}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="advisor"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    height: 68,
    paddingBottom: 8,
    paddingTop: 0,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  iconWrap: {
    width: 84,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    borderTopWidth: 3,
    borderTopColor: 'transparent',
  },
  activeBar: {
    borderTopColor: Colors.primary,
  },
});
