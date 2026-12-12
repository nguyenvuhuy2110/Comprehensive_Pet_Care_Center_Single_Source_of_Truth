import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PAWFECT_THEME } from '@pawfect/shared';
import { PawfectLogoMark } from '@/components/pawfect/PetBrandIcons';
import { PawfectMobileProvider, usePawfectMobile } from '@/context/PawfectAppContext';

function MobileAuthNavigationGate() {
  const { isHydratingSession, user } = usePawfectMobile();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isHydratingSession) return;
    const onLoginRoute = segments[0] === 'login';

    if (!user && !onLoginRoute) {
      router.replace('/login');
    } else if (user && onLoginRoute) {
      router.replace('/(tabs)');
    }
  }, [isHydratingSession, user, segments, router]);

  if (isHydratingSession) {
    return (
      <View style={styles.splashGate}>
        <PawfectLogoMark size={64} />
        <ActivityIndicator
          size="small"
          color={PAWFECT_THEME.colors.primaryPeachPaw}
          style={{ marginTop: 16 }}
        />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: PAWFECT_THEME.colors.backgroundCream },
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <PawfectMobileProvider>
      <StatusBar style="dark" />
      <MobileAuthNavigationGate />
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
});
