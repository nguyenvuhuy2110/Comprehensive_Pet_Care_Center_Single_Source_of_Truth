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
import { PAWFECT_THEME } from '@pawfect/shared';

interface SosRadarPulseButtonProps {
  petName: string;
  onTriggerSos: () => void;
}

/**
 * Nút Cấp Cứu SOS Tỏa Sóng Radar Nhịp Tim 60fps + Rung Cảnh Báo Khẩn Cấp
 */
export function SosRadarPulseButton({ petName, onTriggerSos }: SosRadarPulseButtonProps) {
  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(0.55);

  useEffect(() => {
    ringScale.value = withRepeat(
      withSequence(withTiming(1.18, { duration: 1100 }), withTiming(1, { duration: 0 })),
      -1,
      false,
    );
    ringOpacity.value = withRepeat(
      withSequence(withTiming(0, { duration: 1100 }), withTiming(0.55, { duration: 0 })),
      -1,
      false,
    );
  }, [ringOpacity, ringScale]);

  const pulseRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value,
  }));

  return (
    <View style={styles.wrapper}>
      <Animated.View pointerEvents="none" style={[styles.radarRing, pulseRingStyle]} />

      <Pressable
        onPress={() => {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          onTriggerSos();
        }}
        style={styles.sosCore}
      >
        <Text style={styles.sosIcon}>🚨</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.sosTitle}>BÁO ĐỘNG CẤP CỨU SOS CHO {petName.toUpperCase()}</Text>
          <Text style={styles.sosSub}>
            Bắn còi báo trước bệnh sử & dị ứng tới Phòng Khám gần nhất ngay lập tức!
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    justifyContent: 'center',
    marginVertical: 4,
  },
  radarRing: {
    position: 'absolute',
    top: -4,
    bottom: -4,
    left: -4,
    right: -4,
    borderRadius: 26,
    backgroundColor: PAWFECT_THEME.colors.dangerBerryNose,
  },
  sosCore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: PAWFECT_THEME.colors.dangerBerryNose,
    borderRadius: 22,
    paddingVertical: 15,
    paddingHorizontal: 16,
    shadowColor: PAWFECT_THEME.colors.dangerBerryNose,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 5,
  },
  sosIcon: {
    fontSize: 30,
  },
  sosTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  sosSub: {
    marginTop: 2,
    color: '#FFEAEF',
    fontSize: 11.5,
    fontWeight: '600',
    lineHeight: 16,
  },
});
