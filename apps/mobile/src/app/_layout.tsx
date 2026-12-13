import React, { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import {
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
  useFonts,
} from '@expo-google-fonts/nunito';
import { PAWFECT_THEME } from '@pawfect/shared';
import { QIAOMU_TOKENS } from '@/components/pawfect/AnimateUiPrimitives';
import { PawfectLogoMark, PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { PawfectMobileProvider, usePawfectMobile } from '@/context/PawfectAppContext';

function RealtimePushOverlay() {
  const { latestRealtimeBanner, dismissRealtimeBanner } = usePawfectMobile();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  if (!latestRealtimeBanner) return null;

  return (
    <Animated.View
      entering={FadeInUp.springify().damping(18)}
      exiting={FadeOutUp.duration(220)}
      style={[styles.pushOverlayWrap, { top: Math.max(insets.top + 6, 44) }]}
    >
      <Pressable
        onPress={() => {
          const dest = latestRealtimeBanner.deepLinkMobile || '/(tabs)/notifications';
          dismissRealtimeBanner();
          router.push(dest as '/(tabs)/notifications');
        }}
        style={styles.pushBannerCard}
      >
        <View style={styles.pushIconCircle}>
          <PetVectorIcon
            name="bell-chime"
            size={20}
            color="#FFFFFF"
            secondaryColor="#FFD470"
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.pushEyebrow}>
            THÔNG BÁO REALTIME • {latestRealtimeBanner.branchName || 'PAWFECT CARE'}
          </Text>
          <Text style={styles.pushTitle} numberOfLines={1}>
            {latestRealtimeBanner.title}
          </Text>
          <Text style={styles.pushBody} numberOfLines={2}>
            {latestRealtimeBanner.body}
          </Text>
        </View>
        <Pressable onPress={dismissRealtimeBanner} hitSlop={10} style={styles.pushCloseBtn}>
          <Text style={styles.pushCloseText}>×</Text>
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

function MobileAuthNavigationGate({ fontsReady }: { fontsReady: boolean }) {
  const { isHydratingSession, user } = usePawfectMobile();
  const segments = useSegments();
  const router = useRouter();

  const isBooting = isHydratingSession || !fontsReady;

  useEffect(() => {
    if (isBooting) return;
    const onLoginRoute = segments[0] === 'login';

    if (!user && !onLoginRoute) {
      router.replace('/login');
    } else if (user && onLoginRoute) {
      router.replace('/(tabs)');
    }
  }, [isBooting, user, segments, router]);

  if (isBooting) {
    return (
      <View style={styles.splashGate}>
        <PawfectLogoMark size={68} />
        <Text style={styles.splashBrand}>Pawfect Care</Text>
        <ActivityIndicator
          size="small"
          color={QIAOMU_TOKENS.palette.coralPrimary}
          style={{ marginTop: 14 }}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: QIAOMU_TOKENS.palette.canvasWarm },
        }}
      >
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
      </Stack>
      <RealtimePushOverlay />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });

  const fontsReady = Boolean(fontsLoaded || fontError);

  return (
    <SafeAreaProvider>
      <PawfectMobileProvider>
        <StatusBar style="dark" />
        <MobileAuthNavigationGate fontsReady={fontsReady} />
      </PawfectMobileProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splashGate: {
    flex: 1,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashBrand: {
    marginTop: 10,
    fontSize: 18,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    letterSpacing: -0.3,
  },
  pushOverlayWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 999,
  },
  pushBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#2E2118',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 212, 112, 0.35)',
    shadowColor: '#1E140E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 18,
    elevation: 10,
  },
  pushIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pushEyebrow: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: '#7CEAD0',
  },
  pushTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 1,
  },
  pushBody: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11.5,
    color: '#EADFD6',
    marginTop: 1,
    lineHeight: 15,
  },
  pushCloseBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  pushCloseText: {
    color: '#C7B2A3',
    fontSize: 20,
    fontWeight: '800',
  },
});
