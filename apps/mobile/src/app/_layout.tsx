import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PAWFECT_THEME } from '@pawfect/shared';
import { PawfectMobileProvider } from '@/context/PawfectAppContext';

export default function RootLayout() {
  return (
    <PawfectMobileProvider>
      <StatusBar style="dark" backgroundColor={PAWFECT_THEME.colors.backgroundCream} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: PAWFECT_THEME.colors.backgroundCream },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" />
      </Stack>
    </PawfectMobileProvider>
  );
}
