import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { PAWFECT_THEME, PetSpecies } from '@pawfect/shared';

interface PillPraiseBannerProps {
  petName: string;
  species: PetSpecies;
  message: string | null;
  triggerCount: number;
}

/**
 * Hoạt ảnh thú cưng nhảy cẫng khen ngợi khi hoàn thành cữ uống thuốc đồng bộ gia đình!
 */
export function PillPraiseBanner({
  petName,
  species,
  message,
  triggerCount,
}: PillPraiseBannerProps) {
  const jumpY = useSharedValue(0);
  const starScale = useSharedValue(1);

  useEffect(() => {
    if (triggerCount <= 0) return;
    jumpY.value = withSequence(
      withSpring(-16, { damping: 6, stiffness: 280 }),
      withSpring(0, { damping: 8, stiffness: 240 }),
    );
    starScale.value = withSequence(
      withSpring(1.35, { damping: 6, stiffness: 300 }),
      withSpring(1, { damping: 10, stiffness: 240 }),
    );
  }, [jumpY, starScale, triggerCount]);

  const jumpingPetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: jumpY.value }, { scale: starScale.value }],
  }));

  if (!message) return null;

  return (
    <View style={styles.banner}>
      <Animated.Text style={[styles.jumpingEmoji, jumpingPetStyle]}>
        {species === PetSpecies.CAT ? '🐱🌟' : '🐶🌟'}
      </Animated.Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.headline}>Hoan hô bé {petName} uống thuốc siêu ngoan!</Text>
        <Text style={styles.msg}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.secondaryMintBubble,
    marginTop: 10,
  },
  jumpingEmoji: {
    fontSize: 30,
  },
  headline: {
    fontSize: 13,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  msg: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textCocoa,
    lineHeight: 17,
  },
});
