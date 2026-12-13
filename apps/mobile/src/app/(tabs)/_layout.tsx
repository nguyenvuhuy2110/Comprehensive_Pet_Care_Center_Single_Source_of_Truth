import React, { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { BlurView } from 'expo-blur';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { PAWFECT_THEME } from '@pawfect/shared';
import { QIAOMU_TOKENS } from '@/components/pawfect/AnimateUiPrimitives';
import { PetIconName, PetVectorIcon } from '@/components/pawfect/PetBrandIcons';

function AnimatedTabIconBadge({
  name,
  focused,
  accentHex,
}: {
  name: PetIconName;
  focused: boolean;
  accentHex: string;
}) {
  const pop = useSharedValue(focused ? 1.08 : 1);
  const liftY = useSharedValue(focused ? -2 : 0);

  useEffect(() => {
    pop.value = withSpring(focused ? 1.1 : 1, QIAOMU_TOKENS.spring.bouncy);
    liftY.value = withSpring(focused ? -2 : 0, QIAOMU_TOKENS.spring.snappy);
  }, [focused, pop, liftY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: liftY.value }, { scale: pop.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.iconWrap,
        focused ? { backgroundColor: `${accentHex}26` } : null,
        animStyle,
      ]}
    >
      <PetVectorIcon
        name={name}
        size={21}
        color={focused ? QIAOMU_TOKENS.palette.inkPrimary : QIAOMU_TOKENS.palette.inkMuted}
        secondaryColor={focused ? accentHex : '#D8C5B6'}
      />
    </Animated.View>
  );
}

export default function MainTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: QIAOMU_TOKENS.palette.inkPrimary,
        tabBarInactiveTintColor: QIAOMU_TOKENS.palette.inkMuted,
        tabBarStyle: styles.floatingTabBar,
        tabBarBackground: () =>
          Platform.OS === 'ios' ? (
            <BlurView intensity={82} tint="light" style={styles.absFill} />
          ) : (
            <View style={[styles.absFill, styles.androidGlassFallback]} />
          ),
        tabBarLabelStyle: {
          fontFamily: QIAOMU_TOKENS.fonts.bold,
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
            <AnimatedTabIconBadge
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
            <AnimatedTabIconBadge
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
            <AnimatedTabIconBadge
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
            <AnimatedTabIconBadge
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
            <AnimatedTabIconBadge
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
  absFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  floatingTabBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: Platform.OS === 'ios' ? 22 : 14,
    height: 70,
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: Platform.OS === 'ios' ? 'rgba(255, 252, 248, 0.78)' : 'transparent',
    borderTopWidth: 0,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.94)',
    paddingBottom: 8,
    paddingTop: 7,
    shadowColor: '#A9785C',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 22,
    elevation: 10,
  },
  androidGlassFallback: {
    backgroundColor: 'rgba(255, 252, 248, 0.96)',
  },
  iconWrap: {
    width: 38,
    height: 30,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
