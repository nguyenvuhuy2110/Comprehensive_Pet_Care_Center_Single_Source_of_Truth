import React from 'react';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { PAWFECT_THEME } from '@pawfect/shared';

export default function MainTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: PAWFECT_THEME.colors.primaryPeachHover,
        tabBarInactiveTintColor: PAWFECT_THEME.colors.textLatte,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: PAWFECT_THEME.colors.borderBiscuit,
          height: 66,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '800',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Trang chủ',
          tabBarIcon: () => <Text style={{ fontSize: 20 }}>🏠</Text>,
        }}
      />
      <Tabs.Screen
        name="pets"
        options={{
          title: 'Thú cưng ID',
          tabBarIcon: () => <Text style={{ fontSize: 20 }}>🪪</Text>,
        }}
      />
      <Tabs.Screen
        name="soundboard"
        options={{
          title: 'Gọi Boss',
          tabBarIcon: () => <Text style={{ fontSize: 20 }}>🦆</Text>,
        }}
      />
    </Tabs>
  );
}
