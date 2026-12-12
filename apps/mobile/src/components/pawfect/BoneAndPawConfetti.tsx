import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

const CONFETTI_ITEMS = [
  { emoji: '🦴', leftPct: 10, delay: 0 },
  { emoji: '🐾', leftPct: 24, delay: 90 },
  { emoji: '🐟', leftPct: 38, delay: 160 },
  { emoji: '✨', leftPct: 52, delay: 60 },
  { emoji: '🎀', leftPct: 66, delay: 140 },
  { emoji: '🦴', leftPct: 80, delay: 40 },
  { emoji: '🐾', leftPct: 90, delay: 190 },
];

function FallingPiece({
  emoji,
  leftPct,
  delay,
}: {
  emoji: string;
  leftPct: number;
  delay: number;
}) {
  const translateY = useSharedValue(-20);
  const opacity = useSharedValue(1);
  const rotate = useSharedValue(0);

  useEffect(() => {
    translateY.value = withDelay(delay, withTiming(210, { duration: 1300 }));
    rotate.value = withDelay(delay, withTiming(240, { duration: 1300 }));
    opacity.value = withDelay(delay + 800, withTiming(0, { duration: 500 }));
  }, [delay, opacity, rotate, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { rotate: `${rotate.value}deg` }],
    opacity: opacity.value,
  }));

  return (
    <Animated.Text style={[styles.piece, { left: `${leftPct}%` }, animStyle]}>
      {emoji}
    </Animated.Text>
  );
}

/**
 * Mưa pháo giấy hình Khúc xương thưởng, Cá nhỏ & Dấu chân khi đặt lịch thành công / nhận xu
 */
export function BoneAndPawConfetti({ triggerKey }: { triggerKey: number }) {
  if (triggerKey <= 0) return null;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {CONFETTI_ITEMS.map((item, index) => (
        <FallingPiece
          key={`${triggerKey}-${index}`}
          emoji={item.emoji}
          leftPct={item.leftPct}
          delay={item.delay}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 220,
    zIndex: 50,
    overflow: 'hidden',
  },
  piece: {
    position: 'absolute',
    top: 0,
    fontSize: 22,
  },
});
