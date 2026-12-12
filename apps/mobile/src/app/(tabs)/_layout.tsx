import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { BlurView } from 'expo-blur';
import { PAWFECT_THEME } from '@pawfect/shared';
import { PetIconName, PetVectorIcon } from '@/components/pawfect/PetBrandIcons';

function TabIconBadge({
  name,
  focused,
  accentHex,
}: {
  name: PetIconName;
  focused: boolean;
  accentHex: string;
}) {
  return (
    <View
      style={[
        styles.iconWrap,
        focused ? { backgroundColor: `${accentHex}24`, transform: [{ scale: 1.06 }] } : null,
      ]}
    >
      <PetVectorIcon
        name={name}
        size={22}
        color={focused ? PAWFECT_THEME.colors.textCocoa : PAWFECT_THEME.colors.textLatte}
        secondaryColor={focused ? accentHex : '#D7C4B5'}
      />
    </View>
  );
}

export default function MainTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: PAWFECT_THEME.colors.textCocoa,
        tabBarInactiveTintColor: PAWFECT_THEME.colors.textLatte,
        tabBarStyle: styles.floatingTabBar,
        tabBarBackground: () =>
          Platform.OS === 'ios' ? (
            <BlurView intensity={75} tint="light" style={StyleSheet.absoluteFill} />
          ) : (
            <View style={[StyleSheet.absoluteFill, styles.androidGlassFallback]} />
          ),
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: '800',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Trang chủ',
          tabBarIcon: ({ focused }) => (
            <TabIconBadge
              name="paw-home"
              focused={focused}
              accentHex={PAWFECT_THEME.colors.primaryPeachPaw}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="booking"
        options={{
          title: 'Đặt Spa',
          tabBarIcon: ({ focused }) => (
            <TabIconBadge
              name="spa-scissors"
              focused={focused}
              accentHex={PAWFECT_THEME.colors.accentLavenderCollar}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="vet-care"
        options={{
          title: 'Thú Y & SOS',
          tabBarIcon: ({ focused }) => (
            <TabIconBadge
              name="vet-stethoscope"
              focused={focused}
              accentHex={PAWFECT_THEME.colors.secondaryMintBubble}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: 'Cửa hàng',
          tabBarIcon: ({ focused }) => (
            <TabIconBadge
              name="pet-bowl"
              focused={focused}
              accentHex={PAWFECT_THEME.colors.accentButterBiscuit}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Hồ sơ',
          tabBarIcon: ({ focused }) => (
            <TabIconBadge
              name="pet-id-collar"
              focused={focused}
              accentHex={PAWFECT_THEME.colors.primaryPeachPaw}
            />
          ),
        }}
      />
      <Tabs.Screen name="loyalty" options={{ href: null }} />
      <Tabs.Screen name="pets" options={{ href: null }} />
      <Tabs.Screen name="spa-tracker" options={{ href: null }} />
      <Tabs.Screen name="soundboard" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  floatingTabBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: Platform.OS === 'ios' ? 22 : 14,
    height: 70,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: Platform.OS === 'ios' ? 'rgba(255, 252, 248, 0.76)' : 'transparent',
    borderTopWidth: 0,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    paddingBottom: 8,
    paddingTop: 7,
    shadowColor: '#B8876E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  androidGlassFallback: {
    backgroundColor: 'rgba(255, 252, 248, 0.96)',
  },
  iconWrap: {
    width: 36,
    height: 30,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
