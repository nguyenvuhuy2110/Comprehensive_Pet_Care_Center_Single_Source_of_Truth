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
import { QIAOMU_TOKENS } from './AnimateUiPrimitives';
import { PetVectorIcon } from './PetBrandIcons';

interface SosRadarPulseButtonProps {
  petName: string;
  onTriggerSos: () => void;
}

export function SosRadarPulseButton({ petName, onTriggerSos }: SosRadarPulseButtonProps) {
  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(0.45);

  useEffect(() => {
    ringScale.value = withRepeat(
      withSequence(withTiming(1.06, { duration: 1150 }), withTiming(1, { duration: 0 })),
      -1,
      false,
    );
    ringOpacity.value = withRepeat(
      withSequence(withTiming(0, { duration: 1150 }), withTiming(0.45, { duration: 0 })),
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
        style={({ pressed }) => [
          styles.sosCore,
          pressed ? { transform: [{ scale: 0.97 }] } : null,
        ]}
      >
        <View style={styles.sosShieldCircle}>
          <PetVectorIcon name="sos-shield" size={24} color="#FFFFFF" secondaryColor="#FFD6DE" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sosTitle}>BÁO ĐỘNG CẤP CỨU SOS • {petName.toUpperCase()}</Text>
          <Text style={styles.sosSub}>
            Bắn còi Realtime kèm bệnh sử &amp; dị ứng tới Bác sĩ trực cơ sở gần nhất!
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
    borderRadius: 28,
    backgroundColor: PAWFECT_THEME.colors.dangerBerryNose,
  },
  sosCore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#E34056',
    borderRadius: 24,
    paddingVertical: 15,
    paddingHorizontal: 16,
    shadowColor: '#E34056',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    elevation: 5,
  },
  sosShieldCircle: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
  },
  sosSub: {
    marginTop: 2,
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    color: '#FFEAEF',
    fontSize: 11.5,
    fontWeight: '600',
    lineHeight: 16,
  },
});
