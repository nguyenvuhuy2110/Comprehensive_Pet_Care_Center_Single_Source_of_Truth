import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PAWFECT_THEME } from '@pawfect/shared';

interface ChubbyCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  backgroundColor?: string;
}

/**
 * Thẻ Soft Claymorphism 3D (Chuẩn UI/UX Pro Max):
 * Có viền sáng nổi khối (inner top highlight) + bóng đổ màu kem đào ấm áp tạo độ phồng như đất sét mềm
 */
export function ChubbyCard({
  children,
  style,
  backgroundColor,
}: ChubbyCardProps) {
  if (backgroundColor) {
    return <View style={[styles.outerShadow, styles.customBgCard, { backgroundColor }, style]}>{children}</View>;
  }

  return (
    <View style={[styles.outerShadow, style]}>
      <View style={styles.claySurface}>
        <LinearGradient
          colors={['#FFFFFF', '#FFFCF8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={styles.gradientBg}
        />
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerShadow: {
    borderRadius: 26,
    shadowColor: '#C5957B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 5,
  },
  claySurface: {
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    padding: 18,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    position: 'relative',
  },
  gradientBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  customBgCard: {
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.85)',
    padding: 18,
  },
});
