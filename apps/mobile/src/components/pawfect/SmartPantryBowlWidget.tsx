import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { PAWFECT_THEME, SmartPantryBowlDto } from '@pawfect/shared';
import { JellyPawButton } from './JellyPawButton';

interface SmartPantryBowlWidgetProps {
  bowl: SmartPantryBowlDto;
  onOneTapRefill: () => void;
}

/**
 * Widget Tủ Đồ Ăn Của Bé (Smart Pantry):
 * Minh họa hoạt ảnh 60fps chiếc bát hạt vơi dần theo ngày còn lại & đổ rào rào đầy 100% khi bấm Đặt lại!
 */
export function SmartPantryBowlWidget({
  bowl,
  onOneTapRefill,
}: SmartPantryBowlWidgetProps) {
  const fillWidthPct = useSharedValue(bowl.fillPercent);
  const bounceBowl = useSharedValue(1);

  useEffect(() => {
    fillWidthPct.value = withSpring(bowl.fillPercent, {
      damping: 12,
      stiffness: 180,
    });
    bounceBowl.value = withSpring(1, { damping: 10, stiffness: 260 });
  }, [bounceBowl, bowl.fillPercent, fillWidthPct]);

  const fillBarStyle = useAnimatedStyle(() => ({
    width: `${Math.max(8, Math.min(100, fillWidthPct.value))}%`,
  }));

  return (
    <View
      style={[
        styles.card,
        bowl.needsRefillAlert ? styles.cardAlert : styles.cardHealthy,
      ]}
    >
      <View style={styles.topRow}>
        <Text style={styles.bowlEmoji}>{bowl.needsRefillAlert ? '🥣⚠️' : '🥣✨'}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            Bát hạt thông minh của {bowl.petName} (Smart Pantry)
          </Text>
          <Text style={styles.productName} numberOfLines={1}>
            {bowl.productName}
          </Text>
        </View>
        <View style={styles.daysBadge}>
          <Text style={styles.daysNumber}>Còn {bowl.daysLeft} ngày</Text>
        </View>
      </View>

      {/* Chiếc Bát Minh Họa Trực Quan Đổ Đầy / Vơi Dần */}
      <View style={styles.visualBowlShell}>
        <Animated.View
          style={[
            styles.kibbleFill,
            bowl.needsRefillAlert ? styles.kibbleLow : styles.kibbleFull,
            fillBarStyle,
          ]}
        />
        <Text style={styles.bowlOverlayLabel}>
          🤎 Lượng hạt còn ~{bowl.fillPercent}% ({bowl.dailyConsumptionGrams}g/ngày)
        </Text>
      </View>

      {bowl.needsRefillAlert ? (
        <Text style={styles.alertNote}>
          🔔 Bát hạt sắp chạm đáy rồi! Đặt lại ngay để bé không bị đứt bữa nhé Ba Mẹ!
        </Text>
      ) : (
        <Text style={styles.safeNote}>
          💚 Hạt vừa được đổ đầy ắp thơm giòn! App sẽ tự nhắc lại khi còn 4 ngày.
        </Text>
      )}

      <JellyPawButton
        variant={bowl.needsRefillAlert ? 'peach' : 'mint'}
        emoji="🥣"
        label={
          bowl.needsRefillAlert
            ? 'Đặt Lại 1 Chạm — Đổ Đầy Bát Hạt Ngay!'
            : 'Mua Dự Trữ Thêm 1 Bao Mới'
        }
        onPress={() => {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          onOneTapRefill();
        }}
        style={{ marginTop: 8 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: PAWFECT_THEME.radii.card,
    padding: 16,
    borderWidth: 2,
    gap: 8,
  },
  cardAlert: {
    backgroundColor: PAWFECT_THEME.colors.accentButterSoft,
    borderColor: PAWFECT_THEME.colors.accentButterBiscuit,
  },
  cardHealthy: {
    backgroundColor: '#FFFFFF',
    borderColor: PAWFECT_THEME.colors.secondaryMintBubble,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bowlEmoji: {
    fontSize: 30,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  productName: {
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textLatte,
  },
  daysBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: PAWFECT_THEME.radii.pill,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  daysNumber: {
    fontSize: 11.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  visualBowlShell: {
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3E8DC',
    overflow: 'hidden',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#DECBB7',
  },
  kibbleFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 14,
  },
  kibbleLow: {
    backgroundColor: '#F59E0B',
  },
  kibbleFull: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintBubble,
  },
  bowlOverlayLabel: {
    textAlign: 'center',
    fontSize: 11.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  alertNote: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B45309',
  },
  safeNote: {
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
});
