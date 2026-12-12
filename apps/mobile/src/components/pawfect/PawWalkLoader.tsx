import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { PAWFECT_THEME } from '@pawfect/shared';

function AnimatedPawStep({ index }: { index: number }) {
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    const delayMs = index * PAWFECT_THEME.motion.pawWalkStepIntervalMs;
    translateY.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(withTiming(-7, { duration: 280 }), withTiming(0, { duration: 280 })),
        -1,
        false,
      ),
    );
    opacity.value = withDelay(
      delayMs,
      withRepeat(
        withSequence(withTiming(1, { duration: 280 }), withTiming(0.35, { duration: 280 })),
        -1,
        false,
      ),
    );
  }, [index, opacity, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.Text style={[styles.pawEmoji, animStyle]}>
      🐾
    </Animated.Text>
  );
}

/**
 * Thay thế hoàn toàn vòng xoay ActivityIndicator khô khan bằng 4 dấu chân bước lạch bạch
 */
export function PawWalkLoader({ label = 'Đang gọi các bé cưng...' }: { label?: string }) {
  return (
    <View style={styles.container}>
      <View style={styles.pawsRow}>
        {[0, 1, 2, 3].map((i) => (
          <AnimatedPawStep key={i} index={i} />
        ))}
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  pawsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 6,
  },
  pawEmoji: {
    fontSize: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
  },
});
