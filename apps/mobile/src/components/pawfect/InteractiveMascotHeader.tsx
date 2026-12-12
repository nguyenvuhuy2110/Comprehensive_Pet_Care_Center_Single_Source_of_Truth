import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { isMascotSleepingHour, PAWFECT_THEME } from '@pawfect/shared';

interface InteractiveMascotHeaderProps {
  selectedPetName?: string;
}

/**
 * Linh vật sống theo giờ thật ở Trang chủ:
 * - Ban ngày: Nhún nhảy vẫy chào
 * - Sau 21:00 tối: Cuộn tròn ngủ thở phập phồng kèm bong bóng Zzz...
 * - Chạm tay xoa đầu bé: Nảy lò xo + rung Haptic + thả tim!
 */
export function InteractiveMascotHeader({
  selectedPetName = 'Mochi',
}: InteractiveMascotHeaderProps) {
  const [patsCount, setPatsCount] = useState(0);
  const sleeping = isMascotSleepingHour(new Date().getHours());

  const breatheOrBounce = useSharedValue(0);
  const tapScale = useSharedValue(1);

  useEffect(() => {
    breatheOrBounce.value = withRepeat(
      withSequence(
        withTiming(sleeping ? 1.06 : -5, { duration: sleeping ? 1600 : 900 }),
        withTiming(sleeping ? 1 : 0, { duration: sleeping ? 1600 : 900 }),
      ),
      -1,
      true,
    );
  }, [breatheOrBounce, sleeping]);

  const mascotAnimatedStyle = useAnimatedStyle(() => ({
    transform: sleeping
      ? [{ scale: breatheOrBounce.value * tapScale.value }]
      : [{ translateY: breatheOrBounce.value }, { scale: tapScale.value }],
  }));

  const handlePatHead = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    tapScale.value = withSequence(
      withSpring(1.22, { damping: 8, stiffness: 300 }),
      withSpring(1, { damping: 10, stiffness: 260 }),
    );
    setPatsCount((c) => c + 1);
  };

  return (
    <View style={styles.headerCard}>
      <View style={styles.textColumn}>
        <Text style={styles.badge}>🐾 Pawfect Care Boutique</Text>
        <Text style={styles.greeting}>
          {sleeping
            ? `Suỵt... Bé ${selectedPetName} đang ngủ ngon Zzz`
            : `Hôm nay bé ${selectedPetName} muốn đi tắm thơm không nào?`}
        </Text>
        <Text style={styles.subtitle}>
          {patsCount > 0
            ? `💗 Bạn vừa xoa đầu khen ngoan ${patsCount} lần!`
            : 'Chạm nhẹ vào đầu bé linh vật để cưng nựng nhé~'}
        </Text>
      </View>

      <Pressable onPress={handlePatHead} style={styles.mascotBox}>
        <Animated.View style={mascotAnimatedStyle}>
          <Text style={styles.mascotEmoji}>{sleeping ? '😴🐶' : '🐶🎀'}</Text>
        </Animated.View>
        <Text style={styles.mascotHint}>{sleeping ? 'Zzz...' : 'Chạm xoa đầu'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: PAWFECT_THEME.colors.backgroundSoftApricot,
    borderRadius: PAWFECT_THEME.radii.heroCard,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    padding: 20,
    gap: 12,
  },
  textColumn: {
    flex: 1,
    gap: 6,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    color: PAWFECT_THEME.colors.primaryPeachHover,
    fontWeight: '800',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: PAWFECT_THEME.radii.pill,
  },
  greeting: {
    fontSize: 19,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
    lineHeight: 26,
  },
  subtitle: {
    fontSize: 13,
    color: PAWFECT_THEME.colors.textLatte,
  },
  mascotBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PAWFECT_THEME.colors.surfaceCard,
    borderRadius: PAWFECT_THEME.radii.card,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  mascotEmoji: {
    fontSize: 40,
  },
  mascotHint: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
});
