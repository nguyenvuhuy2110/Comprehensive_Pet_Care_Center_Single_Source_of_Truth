import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { PAWFECT_THEME, PetSpecies, SPA_STAGE_TIMELINE, SpaStage } from '@pawfect/shared';

interface LiveSpaStageAnimatorProps {
  petName: string;
  species: PetSpecies;
  stage: SpaStage;
}

/**
 * Hoạt ảnh sống động 60fps theo từng công đoạn Live Spa:
 * - Đang tắm: Bong bóng xà phòng màu Mint bay lên
 * - Đang sấy: Sóng gió ấm thổi rung rinh
 * - Đang cắt tỉa: Cây kéo nhấp nháy
 * - Hoàn tất: Ngôi sao lấp lánh ✨ tỏa sáng quanh bé
 */
export function LiveSpaStageAnimator({
  petName,
  species,
  stage,
}: LiveSpaStageAnimatorProps) {
  const floatOffset = useSharedValue(0);
  const pulseScale = useSharedValue(1);

  useEffect(() => {
    floatOffset.value = withRepeat(
      withSequence(withTiming(-12, { duration: 900 }), withTiming(4, { duration: 900 })),
      -1,
      true,
    );
    pulseScale.value = withRepeat(
      withSequence(withTiming(1.14, { duration: 750 }), withTiming(0.95, { duration: 750 })),
      -1,
      true,
    );
  }, [floatOffset, pulseScale, stage]);

  const floatingParticleStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatOffset.value }, { scale: pulseScale.value }],
  }));

  const stageMeta =
    SPA_STAGE_TIMELINE.find((s) => s.stage === stage) || SPA_STAGE_TIMELINE[0];
  const petEmoji = species === PetSpecies.CAT ? '🐱' : '🐶';

  const effectParticles: Record<SpaStage, [string, string, string]> = {
    [SpaStage.CHECKED_IN]: ['🐾', '💗', '📋'],
    [SpaStage.BATHING]: ['🫧', '🧼', '🫧'],
    [SpaStage.DRYING_BRUSHING]: ['💨', '☁️', '💨'],
    [SpaStage.STYLING_TRIMMING]: ['✂️', '🎀', '✂️'],
    [SpaStage.READY_SPARKLE]: ['✨', '🌸', '✨'],
  };

  const [p1, p2, p3] = effectParticles[stage];

  return (
    <View style={styles.stageBox}>
      <View style={styles.avatarArena}>
        <Animated.Text style={[styles.particleLeft, floatingParticleStyle]}>{p1}</Animated.Text>
        <View style={styles.petBubble}>
          <Text style={styles.petMainEmoji}>{petEmoji}</Text>
        </View>
        <Animated.Text style={[styles.particleTop, floatingParticleStyle]}>{p2}</Animated.Text>
        <Animated.Text style={[styles.particleRight, floatingParticleStyle]}>{p3}</Animated.Text>
      </View>

      <Text style={styles.stageHeadline}>
        {stageMeta.emoji} {petName}: {stageMeta.titleVi}
      </Text>
      <Text style={styles.stageSub}>{stageMeta.cuteSubtitleVi}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stageBox: {
    alignItems: 'center',
    backgroundColor: PAWFECT_THEME.colors.backgroundSoftApricot,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  avatarArena: {
    width: 140,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  petBubble: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  petMainEmoji: {
    fontSize: 40,
  },
  particleLeft: {
    position: 'absolute',
    left: 6,
    bottom: 12,
    fontSize: 24,
  },
  particleTop: {
    position: 'absolute',
    top: -4,
    right: 36,
    fontSize: 22,
  },
  particleRight: {
    position: 'absolute',
    right: 6,
    bottom: 14,
    fontSize: 24,
  },
  stageHeadline: {
    fontSize: 15,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    textAlign: 'center',
  },
  stageSub: {
    marginTop: 4,
    fontSize: 12,
    color: PAWFECT_THEME.colors.textLatte,
    textAlign: 'center',
    lineHeight: 18,
  },
});
