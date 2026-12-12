import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { BirthdayBoxCardDto, PAWFECT_THEME } from '@pawfect/shared';

interface BirthdayGiftBoxWidgetProps {
  offer: BirthdayBoxCardDto;
  onUnbox: () => void;
}

/**
 * Hộp Quà Sinh Nhật Rung Lắc Mời Chạm Mở Nắp 60fps -> Bật Ra Thiệp Sinh Nhật & Ưu Đãi Sục Bồn Ozone
 */
export function BirthdayGiftBoxWidget({ offer, onUnbox }: BirthdayGiftBoxWidgetProps) {
  const wiggleDeg = useSharedValue(0);

  useEffect(() => {
    if (offer.isClaimed) {
      wiggleDeg.value = 0;
      return;
    }
    wiggleDeg.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 130 }),
        withTiming(8, { duration: 130 }),
        withTiming(-5, { duration: 110 }),
        withTiming(5, { duration: 110 }),
        withTiming(0, { duration: 500 }),
      ),
      -1,
      false,
    );
  }, [offer.isClaimed, wiggleDeg]);

  const shakingStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${wiggleDeg.value}deg` }],
  }));

  if (!offer.isClaimed) {
    return (
      <Pressable
        onPress={() => {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          onUnbox();
        }}
        style={styles.closedBox}
      >
        <Animated.Text style={[styles.bigGiftEmoji, shakingStyle]}>🎁</Animated.Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.closedHeadline}>
            🎂 Sắp tới sinh nhật bé {offer.petName}!
          </Text>
          <Text style={styles.closedHint}>
            Hộp quà Birthday Box đang rung lắc! Chạm tay mở nắp hộp nhận quà riêng cho bé ngay!
          </Text>
        </View>
      </Pressable>
    );
  }

  return (
    <View style={styles.openedCard}>
      <Text style={styles.openedBanner}>🎉 CHÚC MỪNG SINH NHẬT BÉ {offer.petName.toUpperCase()}! 🎂</Text>
      <Text style={styles.openedTitle}>{offer.boxTitle}</Text>
      <Text style={styles.giftSummary}>🧸 Bên trong hộp quà: {offer.giftItemsSummary}</Text>
      {offer.freeBonusNote && <Text style={styles.freeBonus}>🫧 {offer.freeBonusNote}</Text>}
      <Text style={styles.priceHighlight}>
        Ưu đãi mừng tuổi mới chỉ còn: {offer.specialPriceVnd.toLocaleString('vi-VN')}đ
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  closedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    borderRadius: PAWFECT_THEME.radii.card,
    padding: 16,
    borderWidth: 2,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  bigGiftEmoji: {
    fontSize: 44,
  },
  closedHeadline: {
    fontSize: 15,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  closedHint: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
    lineHeight: 17,
  },
  openedCard: {
    backgroundColor: '#FFF9FB',
    borderRadius: PAWFECT_THEME.radii.card,
    padding: 16,
    borderWidth: 2,
    borderColor: '#FF85A1',
    gap: 6,
  },
  openedBanner: {
    fontSize: 12,
    fontWeight: '900',
    color: '#D6336C',
  },
  openedTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  giftSummary: {
    fontSize: 12.5,
    color: PAWFECT_THEME.colors.textCocoa,
    lineHeight: 18,
  },
  freeBonus: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  priceHighlight: {
    marginTop: 4,
    fontSize: 13.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
});
