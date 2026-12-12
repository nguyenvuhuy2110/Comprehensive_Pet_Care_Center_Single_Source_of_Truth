import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { PAWFECT_THEME } from '@pawfect/shared';

interface ChubbyCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  backgroundColor?: string;
}

export function ChubbyCard({
  children,
  style,
  backgroundColor = PAWFECT_THEME.colors.surfaceCard,
}: ChubbyCardProps) {
  return <View style={[styles.card, { backgroundColor }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: PAWFECT_THEME.radii.card,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    padding: 18,
    shadowColor: PAWFECT_THEME.colors.textCocoa,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
});
