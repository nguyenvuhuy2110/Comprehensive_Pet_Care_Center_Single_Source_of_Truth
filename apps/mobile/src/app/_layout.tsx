import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PAWFECT_THEME } from '@pawfect/shared';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" backgroundColor={PAWFECT_THEME.colors.backgroundCream} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: PAWFECT_THEME.colors.backgroundCream },
        }}
      />
    </>
  );
}
