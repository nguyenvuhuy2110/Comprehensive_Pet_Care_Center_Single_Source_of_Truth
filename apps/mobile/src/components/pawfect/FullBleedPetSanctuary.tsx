import React, { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import Animated, {
  Easing,
  FadeIn,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { PAWFECT_THEME, PetSpecies } from '@pawfect/shared';
import {
  AnimatedCoinCounter,
  QIAOMU_TOKENS,
  TactilePressable,
} from './AnimateUiPrimitives';
import { PetIconName, PetVectorIcon } from './PetBrandIcons';

interface FullBleedPetSanctuaryProps {
  petName: string;
  species: PetSpecies;
  breed: string;
  weightKg: number;
  mode?: 'ROOM' | 'SPA_BATH';
}

interface FloatingHeart {
  id: number;
  offsetX: number;
  offsetY: number;
  scale: number;
}

/**
 * PIXAR 3D LIVING PET STAGE (QIAOMU UI + ANIMATE UI 60FPS):
 * - Kết xuất lông tơ & đôi mắt long lanh chuẩn phim hoạt hình Pixar / Zootopia
 * - Chuyển đổi đa tư thế sống động:
 *   1. Tư thế Ngồi Tắm Nắng Vui Tươi (nhịp thở 60fps + nghiêng 3D Gyroscope Parallax)
 *   2. Tư thế Lăn Ngửa Cười Tít Mắt Khi Gãi Bụng (nhấn giữ bụng -> rung Purr Haptics + chuyển pose Belly Bliss!)
 *   3. Tư thế Tắm Bồn Bọt Xà Phòng Thảo Dược 3D (khi ở Spa Live Tracker)
 * - Hiệu ứng ném bánh thưởng bay vòng cung (Flying 3D Treat Arc) vào miệng bé + hạt nắng lơ lửng
 */
export function FullBleedPetSanctuary({
  petName,
  species,
  breed,
  weightKg,
  mode = 'ROOM',
}: FullBleedPetSanctuaryProps) {
  const [happiness, setHappiness] = useState(96);
  const [isBellyBliss, setIsBellyBliss] = useState(false);
  const [flyingTreatIcon, setFlyingTreatIcon] = useState<PetIconName | null>(null);
  const [whisperText, setWhisperText] = useState(
    mode === 'SPA_BATH'
      ? `Chạm tạo bọt thơm • Nghiêng nhẹ iPhone xem góc 3D bồn tắm`
      : `Chạm xoa đầu • Nhấn giữ gãi bụng lăn ngửa • Ném bánh thưởng`,
  );
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);

  const breathScale = useSharedValue(1);
  const bounceY = useSharedValue(0);
  const tiltRotate = useSharedValue(0);
  const parallaxX = useSharedValue(0);
  const parallaxY = useSharedValue(0);
  const squashX = useSharedValue(1);
  const squashY = useSharedValue(1);
  const dustFloat = useSharedValue(0);
  const treatProgress = useSharedValue(0);

  const purrIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const blissTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Nhịp thở sống động + hạt nắng lơ lửng 60fps
  useEffect(() => {
    breathScale.value = withRepeat(
      withSequence(
        withTiming(1.028, { duration: 1850, easing: Easing.inOut(Easing.sin) }),
        withTiming(1.0, { duration: 1850, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    dustFloat.value = withRepeat(
      withSequence(
        withTiming(-10, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
        withTiming(8, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
  }, [breathScale, dustFloat]);

  // Reset trạng thái khi đổi thú cưng
  useEffect(() => {
    setIsBellyBliss(false);
    setWhisperText(
      mode === 'SPA_BATH'
        ? `Chạm vào bồn tắm để tạo thêm bọt thơm cho ${petName}`
        : `Chạm xoa đầu • Nhấn giữ gãi bụng lăn ngửa • Lắc nhẹ iPhone`,
    );
  }, [petName, mode]);

  // Cảm biến Gyroscope 3D Depth Parallax & Lắc máy gọi ăn
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let gyroSub: { remove: () => void } | null = null;
    let accelSub: { remove: () => void } | null = null;
    let lastShakeMs = 0;

    Gyroscope.isAvailableAsync()
      .then((ok) => {
        if (!ok) return;
        Gyroscope.setUpdateInterval(50);
        gyroSub = Gyroscope.addListener((d) => {
          parallaxX.value = withSpring(Math.max(-15, Math.min(15, d.y * 12)), {
            damping: 15,
            stiffness: 120,
          });
          parallaxY.value = withSpring(Math.max(-9, Math.min(9, d.x * 7.5)), {
            damping: 15,
            stiffness: 120,
          });
          tiltRotate.value = withSpring(Math.max(-4.5, Math.min(4.5, d.y * 3.2)), {
            damping: 15,
            stiffness: 120,
          });
        });
      })
      .catch(() => undefined);

    Accelerometer.isAvailableAsync()
      .then((ok) => {
        if (!ok) return;
        Accelerometer.setUpdateInterval(90);
        accelSub = Accelerometer.addListener(({ x, y, z }) => {
          const g = Math.sqrt(x * x + y * y + z * z);
          const now = Date.now();
          if (g > 2.15 && now - lastShakeMs > 1800) {
            lastShakeMs = now;
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            triggerHappyJump(`Nghe tiếng lắc hộp bánh! ${petName} nhảy cẫng lên mừng rỡ!`);
          }
        });
      })
      .catch(() => undefined);

    return () => {
      gyroSub?.remove();
      accelSub?.remove();
    };
  }, [parallaxX, parallaxY, petName, tiltRotate]);

  useEffect(() => {
    return () => {
      if (purrIntervalRef.current) clearInterval(purrIntervalRef.current);
      if (blissTimeoutRef.current) clearTimeout(blissTimeoutRef.current);
    };
  }, []);

  function spawnHearts(count = 3) {
    const now = Date.now();
    const added: FloatingHeart[] = Array.from({ length: count }).map((_, idx) => ({
      id: now + idx + Math.random(),
      offsetX: (Math.random() - 0.5) * 145,
      offsetY: Math.random() * 32,
      scale: 0.85 + Math.random() * 0.35,
    }));
    setHearts((prev) => [...prev.slice(-7), ...added]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((h) => !added.some((a) => a.id === h.id)));
    }, 1050);
  }

  function triggerHappyJump(caption: string) {
    setWhisperText(caption);
    setHappiness((h) => Math.min(100, h + 2));
    spawnHearts(3);
    squashX.value = withSequence(
      withTiming(1.08, { duration: 100 }),
      withSpring(0.95, QIAOMU_TOKENS.spring.bouncy),
      withSpring(1, QIAOMU_TOKENS.spring.snappy),
    );
    squashY.value = withSequence(
      withTiming(0.92, { duration: 100 }),
      withSpring(1.07, QIAOMU_TOKENS.spring.bouncy),
      withSpring(1, QIAOMU_TOKENS.spring.snappy),
    );
    bounceY.value = withSequence(
      withTiming(-20, { duration: 175, easing: Easing.out(Easing.quad) }),
      withSpring(0, QIAOMU_TOKENS.spring.bouncy),
    );
  }

  function tossTreatToPet(icon: PetIconName, caption: string) {
    setFlyingTreatIcon(icon);
    treatProgress.value = 0;
    treatProgress.value = withTiming(1, {
      duration: 430,
      easing: Easing.out(Easing.cubic),
    });
    setTimeout(() => {
      setFlyingTreatIcon(null);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      triggerHappyJump(caption);
    }, 410);
  }

  function handleTapPet() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isBellyBliss) {
      setIsBellyBliss(false);
    }
    triggerHappyJump(
      mode === 'SPA_BATH'
        ? `Bọt thảo dược yến mạch trắng xốp ôm lấy ${petName}!`
        : `${petName} nghiêng đầu cọ má vào tay bạn đầy quấn quýt!`,
    );
  }

  function handleLongPressBelly() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (mode === 'ROOM') {
      setIsBellyBliss(true);
    }
    setWhisperText(
      species === PetSpecies.DOG && mode === 'ROOM'
        ? `${petName} lăn ngửa phơi bụng hồng cười tít mắt hưởng thụ!`
        : `${petName} nhắm nghiền mắt gừ gừ êm ái trong lòng bàn tay bạn...`,
    );
    setHappiness(100);
    spawnHearts(4);
    squashX.value = withSpring(1.04, QIAOMU_TOKENS.spring.bouncy);
    squashY.value = withSpring(0.97, QIAOMU_TOKENS.spring.bouncy);
    if (purrIntervalRef.current) clearInterval(purrIntervalRef.current);
    purrIntervalRef.current = setInterval(() => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      spawnHearts(1);
    }, 240);
  }

  function handlePressOut() {
    if (purrIntervalRef.current) {
      clearInterval(purrIntervalRef.current);
      purrIntervalRef.current = null;
      squashX.value = withSpring(1);
      squashY.value = withSpring(1);
      if (blissTimeoutRef.current) clearTimeout(blissTimeoutRef.current);
      blissTimeoutRef.current = setTimeout(() => {
        setIsBellyBliss(false);
      }, 1500);
    }
  }

  const characterStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: parallaxX.value },
      { translateY: parallaxY.value + bounceY.value },
      { rotate: `${tiltRotate.value}deg` },
      { scaleX: breathScale.value * squashX.value },
      { scaleY: breathScale.value * squashY.value },
    ],
  }));

  const ambientMoteStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -parallaxX.value * 0.6 },
      { translateY: dustFloat.value },
    ],
  }));

  const flyingTreatStyle = useAnimatedStyle(() => {
    const p = treatProgress.value;
    const arcY = -Math.sin(p * Math.PI) * 58 - p * 82;
    const scale = 1.15 - p * 0.4;
    return {
      opacity: p < 0.96 ? 1 : 0,
      transform: [
        { translateY: arcY },
        { scale },
        { rotate: `${p * 240}deg` },
      ],
    };
  });

  // Chọn render 3D Pixar theo loài & tư thế tương tác
  const characterSource =
    mode === 'SPA_BATH'
      ? require('../../../assets/pet-spa-bath-3d.png')
      : species === PetSpecies.CAT
        ? require('../../../assets/bo-pixar-happy.png')
        : isBellyBliss
          ? require('../../../assets/mochi-pixar-belly.png')
          : require('../../../assets/mochi-pixar-happy.png');

  const stageTheme =
    mode === 'SPA_BATH'
      ? {
          grad: ['#E6FAF6', '#F4FDFB'] as [string, string],
          frameBorder: 'rgba(72, 181, 168, 0.22)',
          pillBg: 'rgba(255, 255, 255, 0.92)',
        }
      : {
          grad: ['#FFF5E8', '#FFFCF7'] as [string, string],
          frameBorder: 'rgba(232, 186, 150, 0.28)',
          pillBg: 'rgba(255, 255, 255, 0.92)',
        };

  const interactions =
    mode === 'SPA_BATH'
      ? [
          {
            id: 'foam',
            label: 'Tạo bọt kem',
            icon: 'sponge-foam' as PetIconName,
            msg: `Bọt yến mạch trắng bông phủ thơm lừng lên ${petName}!`,
          },
          {
            id: 'rinse',
            label: 'Nước ấm 38°',
            icon: 'shower-rinse' as PetIconName,
            msg: `Dòng nước ấm 38°C massage thư giãn thật êm dịu!`,
          },
          {
            id: 'dry',
            label: 'Sấy tơi lông',
            icon: 'hair-dryer' as PetIconName,
            msg: `Gió ion âm sấy phồng bộ lông ${petName} mềm như mây!`,
          },
        ]
      : [
          {
            id: 'bone',
            label: 'Ném bánh bơ',
            icon: 'treat-bone' as PetIconName,
            msg: `Măm măm! ${petName} đớp gọn bánh quy bơ giòn rụm!`,
          },
          {
            id: 'salmon',
            label: 'Súp cá hồi',
            icon: 'treat-salmon' as PetIconName,
            msg: `${petName} liếm sạch súp cá hồi Omega-3 mắt sáng long lanh!`,
          },
          {
            id: 'belly',
            label: isBellyBliss ? 'Đang phê bụng' : 'Gãi bụng 3D',
            icon: 'toy-yarn' as PetIconName,
            msg: `${petName} lăn tròn cười híp mắt thích chí!`,
          },
        ];

  return (
    <View style={[styles.outerCard, { borderColor: stageTheme.frameBorder }]}>
      <LinearGradient colors={stageTheme.grad} style={styles.gradientBg} />

      {/* Hạt bụi nắng / bong bóng xà phòng lơ lửng tạo chiều sâu không gian */}
      <Animated.View pointerEvents="none" style={[styles.ambientLayer, ambientMoteStyle]}>
        <View style={[styles.sunMote, { top: 64, left: 26, width: 8, height: 8 }]} />
        <View style={[styles.sunMote, { top: 96, right: 32, width: 11, height: 11 }]} />
        <View style={[styles.sunMote, { top: 185, left: 38, width: 6, height: 6 }]} />
      </Animated.View>

      {/* HUD Kính Mờ Góc Trên (Floating Glass HUD chuẩn Qiaomu UI) */}
      <View style={styles.topHudRow}>
        <View>
          <View style={styles.livePoseBadgeRow}>
            <Text style={styles.petHeroName}>{petName}</Text>
            {isBellyBliss && (
              <View style={styles.blissTag}>
                <Text style={styles.blissTagText}>Phê gãi bụng</Text>
              </View>
            )}
          </View>
          <Text style={styles.petHeroMeta}>
            {breed} • {weightKg} kg
          </Text>
        </View>

        <View style={styles.moodGlassPill}>
          <View style={styles.moodPulseDot} />
          <Text style={styles.moodLabel}>Hạnh phúc </Text>
          <AnimatedCoinCounter
            value={happiness}
            suffix="%"
            textStyle={styles.moodPercentText}
          />
        </View>
      </View>

      {/* SÂN KHẤU NHÂN VẬT HOẠT HÌNH 3D PIXAR SỐNG ĐỘNG */}
      <Pressable
        onPress={handleTapPet}
        onLongPress={handleLongPressBelly}
        onPressOut={handlePressOut}
        delayLongPress={300}
        style={styles.characterViewport}
      >
        {/* Hạt trái tim 3D bay lên với Reanimated Entering/Exiting */}
        {hearts.map((h) => (
          <Animated.View
            key={h.id}
            entering={FadeIn.duration(160)}
            exiting={FadeOutUp.duration(520)}
            pointerEvents="none"
            style={[
              styles.floatingHeartBubble,
              {
                transform: [
                  { translateX: h.offsetX },
                  { translateY: -h.offsetY },
                  { scale: h.scale },
                ],
              },
            ]}
          >
            <Text style={styles.heartGlyph}>♥</Text>
          </Animated.View>
        ))}

        {/* Khung ảnh 3D Pixar bo góc mềm tràn ánh nắng cửa sổ */}
        <Animated.View style={[styles.pixarFrameShadow, characterStyle]}>
          <View style={styles.pixarPhotoMask}>
            <Image
              source={characterSource}
              style={styles.pixarCharacterImg}
              contentFit="cover"
              transition={260}
            />
          </View>
        </Animated.View>

        {/* Vật phẩm bánh thưởng bay vòng cung vào miệng bé */}
        {flyingTreatIcon && (
          <Animated.View pointerEvents="none" style={[styles.flyingTreatWrap, flyingTreatStyle]}>
            <PetVectorIcon name={flyingTreatIcon} size={30} />
          </Animated.View>
        )}
      </Pressable>

      {/* Lời thì thầm biểu cảm của bé */}
      <Text style={styles.whisperCaption} numberOfLines={1}>
        {whisperText}
      </Text>

      {/* Dải 3 Nút Tương Tác Tactile Spring (Animate UI Lift & Bounce) */}
      <View style={styles.interactDock}>
        {interactions.map((act) => (
          <TactilePressable
            key={act.id}
            scaleTo={0.93}
            haptic="medium"
            onPress={() => {
              if (act.id === 'belly' && mode === 'ROOM') {
                const nextBliss = !isBellyBliss;
                setIsBellyBliss(nextBliss);
                triggerHappyJump(
                  nextBliss
                    ? `${petName} lăn ngửa ra thảm nắng cười tít mắt khi được gãi bụng!`
                    : `${petName} bật dậy vẫy đuôi tít mù nhìn bạn!`,
                );
              } else {
                tossTreatToPet(act.icon, act.msg);
              }
            }}
            style={styles.dockItemWrap}
          >
            <View
              style={[
                styles.interactPill,
                act.id === 'belly' && isBellyBliss ? styles.interactPillActive : null,
              ]}
            >
              <PetVectorIcon name={act.icon} size={17} />
              <Text
                style={[
                  styles.interactPillLabel,
                  act.id === 'belly' && isBellyBliss ? styles.interactPillLabelActive : null,
                ]}
                numberOfLines={1}
              >
                {act.label}
              </Text>
            </View>
          </TactilePressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerCard: {
    borderRadius: 34,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 15,
    borderWidth: 1,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#B88967',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 22,
    elevation: 5,
  },
  gradientBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  ambientLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sunMote: {
    position: 'absolute',
    borderRadius: 99,
    backgroundColor: 'rgba(255, 206, 138, 0.45)',
  },
  topHudRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 4,
    zIndex: 4,
  },
  livePoseBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  petHeroName: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 25,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    letterSpacing: -0.5,
  },
  blissTag: {
    backgroundColor: '#FFE4EC',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  blissTagText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#E04668',
  },
  petHeroMeta: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12.5,
    fontWeight: '600',
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: 1,
  },
  moodGlassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
  },
  moodPulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#2EC28B',
    marginRight: 5,
  },
  moodLabel: {
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 11.5,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  moodPercentText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 12,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  characterViewport: {
    width: '100%',
    height: 274,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginVertical: 8,
  },
  pixarFrameShadow: {
    width: 266,
    height: 266,
    borderRadius: 36,
    shadowColor: '#8F6242',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 6,
  },
  pixarPhotoMask: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.92)',
    backgroundColor: '#FBF2E6',
  },
  pixarCharacterImg: {
    width: 260,
    height: 260,
  },
  flyingTreatWrap: {
    position: 'absolute',
    bottom: 6,
    zIndex: 15,
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 22,
    shadowColor: '#B8876E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  floatingHeartBubble: {
    position: 'absolute',
    top: 26,
    zIndex: 16,
    backgroundColor: '#FFE5EE',
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  heartGlyph: {
    color: '#FF4F72',
    fontSize: 15,
    fontWeight: '900',
  },
  whisperCaption: {
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 12,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginBottom: 11,
    textAlign: 'center',
  },
  interactDock: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  dockItemWrap: {
    flex: 1,
  },
  interactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10.5,
    paddingHorizontal: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(227, 206, 188, 0.55)',
    shadowColor: '#B58468',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  interactPillActive: {
    backgroundColor: '#FFF0F3',
    borderColor: '#FF8BA0',
  },
  interactPillLabel: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  interactPillLabelActive: {
    color: '#D63C5E',
  },
});
