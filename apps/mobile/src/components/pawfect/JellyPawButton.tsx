import React from 'react';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { PAWFECT_THEME } from '@pawfect/shared';

interface JellyPawButtonProps {
  label: string;
  emoji?: string;
  variant?: 'peach' | 'mint' | 'berrySos';
  onPress?: () => void;
  style?: ViewStyle;
}

/**
 * Nút bấm đàn hồi lò xo 60fps "Jelly Paw" + Rung xúc giác nhẹ như chạm đệm thịt bàn chân mèo
 */
export function JellyPawButton({
  label,
  emoji = '🐾',
  variant = 'peach',
  onPress,
  style,
}: JellyPawButtonProps) {
  const scale = useSharedValue(1);
  const { damping, stiffness, mass, pressScale } = PAWFECT_THEME.motion.jellyPawSpring;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const bgMap = {
    peach: PAWFECT_THEME.colors.primaryPeachPaw,
    mint: PAWFECT_THEME.colors.secondaryMintBubble,
    berrySos: PAWFECT_THEME.colors.dangerBerryNose,
  };

  return (
    <Pressable
      onPressIn={() => {
        scale.value = withSpring(pressScale, { damping, stiffness, mass });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping, stiffness, mass });
      }}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
    >
      <Animated.View style={[styles.button, { backgroundColor: bgMap[variant] }, animatedStyle, style]}>
        <Text style={styles.buttonText}>
          {emoji} {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: PAWFECT_THEME.radii.pill,
    paddingVertical: 14,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: PAWFECT_THEME.colors.primaryPeachPaw,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 4,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
