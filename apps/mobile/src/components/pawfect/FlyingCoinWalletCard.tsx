import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { evaluateMembershipTierByCoins, PAWFECT_THEME } from '@pawfect/shared';

interface FlyingCoinWalletCardProps {
  memberName: string;
  pawCoins: number;
  coinBurstTrigger: number;
}

/**
 * Thẻ Thành Viên Pastel Theo Hạng + Hoạt Ảnh Xu Xương Thưởng Bay Vòng Cung Rót Vào Ví 60fps
 */
export function FlyingCoinWalletCard({
  memberName,
  pawCoins,
  coinBurstTrigger,
}: FlyingCoinWalletCardProps) {
  const tierMeta = evaluateMembershipTierByCoins(pawCoins);

  const coinX = useSharedValue(-90);
  const coinY = useSharedValue(34);
  const coinOpacity = useSharedValue(0);
  const walletBounce = useSharedValue(1);

  useEffect(() => {
    if (coinBurstTrigger <= 0) return;
    coinX.value = -90;
    coinY.value = 34;
    coinOpacity.value = 1;

    coinX.value = withTiming(0, { duration: 520 });
    coinY.value = withSequence(
      withTiming(-24, { duration: 260 }),
      withTiming(0, { duration: 260 }),
    );
    coinOpacity.value = withSequence(
      withTiming(1, { duration: 440 }),
      withTiming(0, { duration: 120 }),
    );
    walletBounce.value = withSequence(
      withTiming(1, { duration: 450 }),
      withSpring(1.18, { damping: 7, stiffness: 300 }),
      withSpring(1, { damping: 10, stiffness: 240 }),
    );
  }, [coinBurstTrigger, coinOpacity, coinX, coinY, walletBounce]);

  const flyingCoinStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: coinX.value }, { translateY: coinY.value }],
    opacity: coinOpacity.value,
  }));

  const walletPillStyle = useAnimatedStyle(() => ({
    transform: [{ scale: walletBounce.value }],
  }));

  return (
    <View style={[styles.card, { backgroundColor: tierMeta.pastelBgHex }]}>
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.tierTag}>
            {tierMeta.badgeEmoji} {tierMeta.titleVi.toUpperCase()}
          </Text>
          <Text style={styles.memberName}>{memberName}</Text>
        </View>

        <View style={styles.walletContainer}>
          <Animated.Text style={[styles.flyingCoin, flyingCoinStyle]}>🦴✨</Animated.Text>
          <Animated.View style={[styles.walletPill, walletPillStyle]}>
            <Text style={styles.coinsValue}>🦴 {pawCoins} Xu</Text>
          </Animated.View>
        </View>
      </View>

      <Text style={styles.perksText}>✨ Đặc quyền: {tierMeta.perksSummaryVi}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: PAWFECT_THEME.radii.heroCard,
    padding: 18,
    borderWidth: 2,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  tierTag: {
    fontSize: 11,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  memberName: {
    marginTop: 2,
    fontSize: 19,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  walletContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flyingCoin: {
    position: 'absolute',
    fontSize: 22,
    zIndex: 10,
  },
  walletPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: PAWFECT_THEME.radii.pill,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.accentButterBiscuit,
  },
  coinsValue: {
    fontSize: 15,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  perksText: {
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
    lineHeight: 18,
  },
});
