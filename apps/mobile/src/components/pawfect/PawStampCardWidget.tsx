import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { CustomerComboPassCardDto, PAWFECT_THEME } from '@pawfect/shared';
import { JellyPawButton } from './JellyPawButton';

function StampCell({
  index,
  isStamped,
  isLatestSlammed,
  isBonus,
}: {
  index: number;
  isStamped: boolean;
  isLatestSlammed: boolean;
  isBonus: boolean;
}) {
  const scale = useSharedValue(isLatestSlammed ? PAWFECT_THEME.motion.stampSlamSpring.initialScale : 1);

  useEffect(() => {
    if (isLatestSlammed && isStamped) {
      scale.value = PAWFECT_THEME.motion.stampSlamSpring.initialScale;
      scale.value = withSpring(1, {
        damping: PAWFECT_THEME.motion.stampSlamSpring.damping,
        stiffness: PAWFECT_THEME.motion.stampSlamSpring.stiffness,
        mass: PAWFECT_THEME.motion.stampSlamSpring.mass,
      });
    }
  }, [isLatestSlammed, isStamped, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: '-8deg' }],
  }));

  return (
    <View style={[styles.cell, isBonus ? styles.bonusCell : undefined]}>
      {isStamped ? (
        <Animated.View style={[styles.stampedBadge, animStyle]}>
          <Text style={{ fontSize: 18 }}>🐾</Text>
        </Animated.View>
      ) : (
        <Text style={styles.emptyText}>{isBonus ? '🎁 TẶNG' : `Ô ${index + 1}`}</Text>
      )}
    </View>
  );
}

/**
 * Sổ Tắm Điện Tử Giao Diện Phiếu 12 Ô Đóng Dấu Chân "CỘP!" (Paw Stamp Slam 60fps) & Mã QR Gia Đình
 */
export function PawStampCardWidget({
  pass,
  lastSlammedIndex,
  onSimulateCheckInStamp,
}: {
  pass: CustomerComboPassCardDto;
  lastSlammedIndex: number | null;
  onSimulateCheckInStamp: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>🎟️ {pass.comboName}</Text>
          <Text style={styles.subText}>
            Dùng chung cho cả Ba &amp; Mẹ • Còn {pass.remainingSessions}/{pass.totalSessions} buổi
          </Text>
        </View>
        <View style={styles.qrMiniBox}>
          <Text style={styles.qrCodeLabel}>▣ QR</Text>
          <Text style={styles.qrCodeSmall}>{pass.passQrCode}</Text>
        </View>
      </View>

      <View style={styles.grid}>
        {Array.from({ length: pass.totalSessions }).map((_, idx) => (
          <StampCell
            key={idx}
            index={idx}
            isStamped={idx < pass.usedSessions}
            isLatestSlammed={lastSlammedIndex === idx}
            isBonus={idx >= pass.totalSessions - 2}
          />
        ))}
      </View>

      <JellyPawButton
        emoji="🐾"
        label="Quét QR Đóng Con Dấu Chân 'CỘP!' Thử Ngay"
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          onSimulateCheckInStamp();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: PAWFECT_THEME.radii.card,
    borderWidth: 2,
    borderColor: PAWFECT_THEME.colors.accentLavenderCollar,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    fontSize: 14.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  subText: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  qrMiniBox: {
    backgroundColor: PAWFECT_THEME.colors.accentLavenderSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: 'center',
  },
  qrCodeLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  qrCodeSmall: {
    fontSize: 9.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textLatte,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  cell: {
    width: '22%',
    aspectRatio: 1,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bonusCell: {
    backgroundColor: PAWFECT_THEME.colors.accentButterSoft,
    borderColor: PAWFECT_THEME.colors.accentButterBiscuit,
  },
  stampedBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 10,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textMutedSand,
  },
});
