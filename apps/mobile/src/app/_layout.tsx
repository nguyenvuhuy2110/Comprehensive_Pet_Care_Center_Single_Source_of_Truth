import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
  useFonts,
} from '@expo-google-fonts/nunito';
import { PAWFECT_THEME } from '@pawfect/shared';
import { QIAOMU_TOKENS } from '@/components/pawfect/AnimateUiPrimitives';
import { PawfectLogoMark } from '@/components/pawfect/PetBrandIcons';
import { PawfectMobileProvider, usePawfectMobile } from '@/context/PawfectAppContext';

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
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: QIAOMU_TOKENS.palette.canvasWarm },
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="(tabs)" />
    </Stack>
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
    <PawfectMobileProvider>
      <StatusBar style="dark" />
      <MobileAuthNavigationGate fontsReady={fontsReady} />
    </PawfectMobileProvider>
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
});
