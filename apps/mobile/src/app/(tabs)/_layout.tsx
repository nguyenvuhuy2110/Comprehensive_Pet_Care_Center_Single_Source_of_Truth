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
          height: 68,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: '800',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Trang chủ',
          tabBarIcon: () => <Text style={{ fontSize: 19 }}>🏠</Text>,
        }}
      />
      <Tabs.Screen
        name="booking"
        options={{
          title: 'Đặt Spa',
          tabBarIcon: () => <Text style={{ fontSize: 19 }}>✂️</Text>,
        }}
      />
      <Tabs.Screen
        name="vet-care"
        options={{
          title: 'Thú Y & SOS',
          tabBarIcon: () => <Text style={{ fontSize: 19 }}>🩺</Text>,
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: 'Cửa hàng',
          tabBarIcon: () => <Text style={{ fontSize: 19 }}>🥣</Text>,
        }}
      />
      <Tabs.Screen
        name="loyalty"
        options={{
          title: 'Thành viên',
          tabBarIcon: () => <Text style={{ fontSize: 19 }}>👑</Text>,
        }}
      />
      <Tabs.Screen
        name="pets"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="spa-tracker"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="soundboard"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
