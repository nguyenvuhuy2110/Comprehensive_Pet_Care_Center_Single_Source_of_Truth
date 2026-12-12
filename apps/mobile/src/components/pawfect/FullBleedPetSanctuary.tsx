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
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { PAWFECT_THEME, PetSpecies } from '@pawfect/shared';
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
}

/**
 * Sân khấu Căn Phòng Thú Cưng Toàn Cảnh Tràn Viền (Full-Bleed Pixar/PopMart 3D Clay Sanctuary):
 * - Thay thế khối cầu hình học thô bằng Nhân vật 3D Clay kết xuất sắc sảo như phim Pixar/PopMart
 * - Hòa quyện không viền vào nền Kem Ấm (#FFF6EC / #EDFBF8) cực kỳ thoáng mắt chuẩn iOS hiện đại
 * - Giữ nguyên trọn bộ tương tác cảm biến iPhone:
 *   + Nghiêng iPhone (Gyroscope 3D Parallax)
 *   + Lắc iPhone gọi bé nhảy nhót xin ăn
 *   + Chạm xoa đầu nảy Jelly + Bắn hạt tim bay lên
 *   + Nhấn giữ gãi bụng rung nhịp tiếng mèo gừ (Purr Haptics)
 *   + Bấm thưởng Xương bơ / Cá hồi / Chơi bóng len
 */
export function FullBleedPetSanctuary({
  petName,
  species,
  breed,
  weightKg,
  mode = 'ROOM',
}: FullBleedPetSanctuaryProps) {
  const [happiness, setHappiness] = useState(96);
  const [whisperText, setWhisperText] = useState(
    mode === 'SPA_BATH'
      ? `Chạm vào bồn tắm để tạo thêm bọt thơm cho ${petName}`
      : `Chạm xoa đầu • Nhấn giữ gãi bụng • Nghiêng hoặc lắc nhẹ iPhone`,
  );
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);

  const breathScale = useSharedValue(1);
  const bounceY = useSharedValue(0);
  const tiltRotate = useSharedValue(0);
  const parallaxX = useSharedValue(0);
  const parallaxY = useSharedValue(0);
  const squashX = useSharedValue(1);
  const squashY = useSharedValue(1);

  const purrIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Nhịp thở sống động liên tục 60fps
  useEffect(() => {
    breathScale.value = withRepeat(
      withSequence(
        withTiming(1.028, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
        withTiming(1.0, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
  }, [breathScale]);

  // Cảm biến Gyroscope Parallax & Lắc máy gọi ăn trên iPhone
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let gyroSub: { remove: () => void } | null = null;
    let accelSub: { remove: () => void } | null = null;
    let lastShakeMs = 0;

    Gyroscope.isAvailableAsync()
      .then((ok) => {
        if (!ok) return;
        Gyroscope.setUpdateInterval(55);
        gyroSub = Gyroscope.addListener((d) => {
          parallaxX.value = withSpring(Math.max(-14, Math.min(14, d.y * 11)), {
            damping: 14,
            stiffness: 110,
          });
          parallaxY.value = withSpring(Math.max(-8, Math.min(8, d.x * 7)), {
            damping: 14,
            stiffness: 110,
          });
          tiltRotate.value = withSpring(Math.max(-5, Math.min(5, d.y * 3.5)), {
            damping: 14,
            stiffness: 110,
          });
        });
      })
      .catch(() => undefined);

    Accelerometer.isAvailableAsync()
      .then((ok) => {
        if (!ok) return;
        Accelerometer.setUpdateInterval(95);
        accelSub = Accelerometer.addListener(({ x, y, z }) => {
          const g = Math.sqrt(x * x + y * y + z * z);
          const now = Date.now();
          if (g > 2.15 && now - lastShakeMs > 1800) {
            lastShakeMs = now;
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            triggerHappyJump(`Nghe tiếng xóc hạt! ${petName} nhảy cẫng lên xin ăn kìa!`);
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
    };
  }, []);

  function spawnHearts(count = 2) {
    const now = Date.now();
    const added: FloatingHeart[] = Array.from({ length: count }).map((_, idx) => ({
      id: now + idx + Math.random(),
      offsetX: (Math.random() - 0.5) * 110,
    }));
    setHearts((prev) => [...prev.slice(-6), ...added]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((h) => !added.some((a) => a.id === h.id)));
    }, 1100);
  }

  function triggerHappyJump(caption: string) {
    setWhisperText(caption);
    setHappiness((h) => Math.min(100, h + 2));
    spawnHearts(3);
    squashX.value = withSequence(
      withTiming(1.09, { duration: 110 }),
      withSpring(0.95, { damping: 9, stiffness: 220 }),
      withSpring(1, { damping: 10, stiffness: 180 }),
    );
    squashY.value = withSequence(
      withTiming(0.91, { duration: 110 }),
      withSpring(1.07, { damping: 9, stiffness: 220 }),
      withSpring(1, { damping: 10, stiffness: 180 }),
    );
    bounceY.value = withSequence(
      withTiming(-22, { duration: 190, easing: Easing.out(Easing.quad) }),
      withSpring(0, { damping: 9, stiffness: 190 }),
    );
  }

  function handleTapPet() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    triggerHappyJump(
      mode === 'SPA_BATH'
        ? `Bọt xà phòng thảo dược thơm lừng quanh ${petName}!`
        : `${petName} tít mắt thích thú khi được bạn xoa đầu!`,
    );
  }

  function handleLongPressBelly() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    setWhisperText(`${petName} đang gừ gừ êm ái hưởng thụ trong lòng bàn tay bạn...`);
    setHappiness(100);
    spawnHearts(4);
    squashX.value = withSpring(1.06);
    squashY.value = withSpring(0.95);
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

  const characterSource =
    mode === 'SPA_BATH'
      ? require('../../../assets/pet-spa-bath-3d.png')
      : species === PetSpecies.CAT
        ? require('../../../assets/pet-lu-3d.png')
        : require('../../../assets/pet-mochi-3d.png');

  const bgGradient: [string, string] =
    mode === 'SPA_BATH' ? ['#EDFBF8', '#EDFBF8'] : ['#FFF6EC', '#FFF6EC'];

  return (
    <LinearGradient colors={bgGradient} style={styles.sanctuaryContainer}>
      {/* Thanh thông tin bé nhẹ tựa mây ở góc trên */}
      <View style={styles.topFloatingInfo}>
        <View>
          <Text style={styles.petHeroName}>{petName}</Text>
          <Text style={styles.petHeroMeta}>
            {breed} • {weightKg} kg
          </Text>
        </View>
        <View style={styles.moodChip}>
          <View style={styles.moodDot} />
          <Text style={styles.moodText}>Vui vẻ {happiness}%</Text>
        </View>
      </View>

      {/* Vùng chạm Nhân vật 3D Clay Pixar/PopMart Tràn Viền */}
      <Pressable
        onPress={handleTapPet}
        onLongPress={handleLongPressBelly}
        onPressOut={handlePressOut}
        delayLongPress={360}
        style={styles.characterTouchStage}
      >
        {/* Các hạt tim hồng bay lên khi vuốt ve / cho ăn */}
        {hearts.map((h) => (
          <View
            key={h.id}
            pointerEvents="none"
            style={[styles.floatingHeartBadge, { transform: [{ translateX: h.offsetX }] }]}
          >
            <Text style={styles.heartSymbol}>♥</Text>
          </View>
        ))}

        <Animated.View style={[styles.characterArtWrap, characterStyle]}>
          <Image
            source={characterSource}
            style={styles.characterImage}
            contentFit="contain"
            transition={220}
          />
        </Animated.View>
      </Pressable>

      {/* Dòng thì thầm nhỏ tinh tế */}
      <Text style={styles.whisperCaption} numberOfLines={1}>
        {whisperText}
      </Text>

      {/* 3 Nút Viên Thuốc Tương Tác Nhỏ Xinh (Không đóng khung nặng nề) */}
      <View style={styles.miniInteractRow}>
        {(
          mode === 'SPA_BATH'
            ? [
                {
                  id: 'foam',
                  label: 'Thêm bọt tắm',
                  icon: 'sponge-foam' as PetIconName,
                  msg: `Bọt yến mạch trắng bông phủ thơm lừng lên ${petName}!`,
                },
                {
                  id: 'rinse',
                  label: 'Tráng nước ấm',
                  icon: 'shower-rinse' as PetIconName,
                  msg: `Nước ấm 38°C tráng sạch bọt thật êm dịu!`,
                },
                {
                  id: 'dry',
                  label: 'Sấy bông lông',
                  icon: 'hair-dryer' as PetIconName,
                  msg: `Gió ấm sấy phồng lông ${petName} mềm mượt như bông!`,
                },
              ]
            : [
                {
                  id: 'bone',
                  label: 'Thưởng bánh',
                  icon: 'treat-bone' as PetIconName,
                  msg: `Măm măm! ${petName} đớp gọn bánh quy bơ giòn rụm!`,
                },
                {
                  id: 'salmon',
                  label: 'Súp cá hồi',
                  icon: 'treat-salmon' as PetIconName,
                  msg: `${petName} liếm sạch súp cá hồi Omega-3 ngon lành!`,
                },
                {
                  id: 'yarn',
                  label: 'Chơi bóng',
                  icon: 'toy-yarn' as PetIconName,
                  msg: `${petName} vồ cuộn bóng len lăn tròn thích chí!`,
                },
              ]
        ).map((act) => (
          <Pressable
            key={act.id}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              triggerHappyJump(act.msg);
            }}
            style={({ pressed }) => [
              styles.interactPill,
              pressed ? { transform: [{ scale: 0.94 }] } : null,
            ]}
          >
            <PetVectorIcon name={act.icon} size={17} />
            <Text style={styles.interactPillLabel}>{act.label}</Text>
          </Pressable>
        ))}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  sanctuaryContainer: {
    borderRadius: 34,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    alignItems: 'center',
  },
  topFloatingInfo: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  petHeroName: {
    fontSize: 24,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    letterSpacing: -0.5,
  },
  petHeroMeta: {
    fontSize: 12.5,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
    marginTop: 1,
  },
  moodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
  },
  moodDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#3CC28A',
  },
  moodText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  characterTouchStage: {
    width: '100%',
    height: 236,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  characterArtWrap: {
    width: 236,
    height: 236,
    alignItems: 'center',
    justifyContent: 'center',
  },
  characterImage: {
    width: 232,
    height: 232,
  },
  floatingHeartBadge: {
    position: 'absolute',
    top: 22,
    zIndex: 10,
    backgroundColor: '#FFE5EC',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartSymbol: {
    color: '#FF5C77',
    fontSize: 15,
    fontWeight: '900',
  },
  whisperCaption: {
    fontSize: 12,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
    marginBottom: 12,
    textAlign: 'center',
  },
  miniInteractRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  interactPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    borderRadius: 20,
    shadowColor: '#C5957B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  interactPillLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
});
