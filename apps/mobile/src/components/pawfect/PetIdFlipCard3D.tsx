import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Rect } from 'react-native-svg';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Gyroscope } from 'expo-sensors';
import { PAWFECT_THEME, PetCardDto, PetSpecies } from '@pawfect/shared';
import { QIAOMU_TOKENS } from './AnimateUiPrimitives';
import { PawfectLogoMark, PetVectorIcon } from './PetBrandIcons';

interface PetIdFlipCard3DProps {
  pet: PetCardDto;
}

export function PetIdFlipCard3D({ pet }: PetIdFlipCard3DProps) {
  const spin = useSharedValue(0);
  const tiltX = useSharedValue(0);
  const tiltY = useSharedValue(0);
  const holoShift = useSharedValue(0);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: { remove: () => void } | null = null;
    Gyroscope.isAvailableAsync()
      .then((ok) => {
        if (!ok) return;
        Gyroscope.setUpdateInterval(60);
        sub = Gyroscope.addListener((data) => {
          tiltY.value = withSpring(Math.max(-10, Math.min(10, data.y * 7)), {
            damping: 15,
            stiffness: 120,
          });
          tiltX.value = withSpring(Math.max(-8, Math.min(8, -data.x * 6)), {
            damping: 15,
            stiffness: 120,
          });
          holoShift.value = withSpring(Math.max(-90, Math.min(90, data.y * 65)), {
            damping: 16,
            stiffness: 110,
          });
        });
      })
      .catch(() => undefined);

    return () => sub?.remove();
  }, [holoShift, tiltX, tiltY]);

  const handleFlip = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    spin.value = withTiming(spin.value === 0 ? 1 : 0, {
      duration: PAWFECT_THEME.motion.cardFlipDurationMs,
    });
  };

  const frontAnimatedStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(spin.value, [0, 1], [0, 180]) + tiltY.value;
    return {
      transform: [
        { perspective: 1200 },
        { rotateX: `${tiltX.value}deg` },
        { rotateY: `${rotateY}deg` },
      ],
      backfaceVisibility: 'hidden',
    };
  });

  const backAnimatedStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(spin.value, [0, 1], [180, 360]) + tiltY.value;
    return {
      transform: [
        { perspective: 1200 },
        { rotateX: `${tiltX.value}deg` },
        { rotateY: `${rotateY}deg` },
      ],
      backfaceVisibility: 'hidden',
    };
  });

  const holoSheenStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: holoShift.value }, { rotate: '22deg' }],
  }));

  const portraitSource =
    pet.species === PetSpecies.CAT
      ? require('../../../assets/bo-pixar-happy.png')
      : require('../../../assets/mochi-pixar-happy.png');

  return (
    <Pressable onPress={handleFlip} style={styles.wrapper}>
      {/* MẶT TRƯỚC */}
      <Animated.View style={[styles.cardShadowWrap, frontAnimatedStyle]}>
        <View style={[styles.cardFace, styles.frontBorder]}>
          <LinearGradient
            colors={['#FFF5EF', '#FFFFFF', '#F5EEFF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.absFill}
          />
          <Animated.View pointerEvents="none" style={[styles.hologramBand, holoSheenStyle]}>
            <LinearGradient
              colors={[
                'rgba(255,255,255,0)',
                'rgba(255, 182, 193, 0.24)',
                'rgba(154, 240, 228, 0.28)',
                'rgba(198, 168, 255, 0.24)',
                'rgba(255,255,255,0)',
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ flex: 1 }}
            />
          </Animated.View>

          <View style={styles.topHeaderRow}>
            <View style={styles.brandBadgeRow}>
              <PawfectLogoMark size={22} />
              <Text style={styles.idCardHeader}>PAWFECT CITIZEN ID • 3D</Text>
            </View>
            <View style={styles.flipPill}>
              <PetVectorIcon
                name="gyro-tilt"
                size={13}
                color={PAWFECT_THEME.colors.primaryPeachHover}
              />
              <Text style={styles.flipHint}>Chạm lật thẻ</Text>
            </View>
          </View>

          <View style={styles.profileRow}>
            <View style={styles.earAvatarFrame}>
              <Image source={portraitSource} style={styles.portraitImg} contentFit="cover" />
              <View style={styles.cornerCrown}>
                <PetVectorIcon name="royal-crown" size={16} />
              </View>
            </View>

            <View style={styles.infoColumn}>
              <Text style={styles.petName} numberOfLines={1}>
                {pet.name}
              </Text>
              <Text style={styles.breedText} numberOfLines={1}>
                {pet.breed} • {pet.weightKg} kg
              </Text>
              <Text style={styles.metaText} numberOfLines={1}>
                {pet.isNeutered ? 'Đã triệt sản' : 'Chưa triệt sản'} • Mã {pet.qrTagCode}
              </Text>
            </View>
          </View>

          <View style={styles.tagsRow}>
            {pet.personalityTags.slice(0, 3).map((tag) => (
              <View key={tag} style={styles.tagPill}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>

          {pet.preferredStyleSummary ? (
            <View style={styles.formulaBanner}>
              <PetVectorIcon name="spa-scissors" size={14} color="#6D48C7" secondaryColor="#B892FF" />
              <Text style={styles.formulaText} numberOfLines={1}>
                {pet.preferredStyleSummary}
              </Text>
            </View>
          ) : null}
        </View>
      </Animated.View>

      {/* MẶT SAU */}
      <Animated.View style={[styles.cardShadowWrap, backAnimatedStyle]}>
        <View style={[styles.cardFace, styles.backBorder]}>
          <LinearGradient
            colors={['#E9FAF7', '#FFFDF9', '#FFEFE9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.absFill}
          />
          <View style={styles.topHeaderRow}>
            <View style={styles.brandBadgeRow}>
              <PetVectorIcon
                name="pet-id-collar"
                size={18}
                color={PAWFECT_THEME.colors.secondaryMintDark}
              />
              <Text style={styles.idCardHeaderBack}>SMART QR COLLAR • CHỐNG THẤT LẠC</Text>
            </View>
            <Text style={styles.flipHint}>Mặt trước</Text>
          </View>

          <View style={styles.qrBox}>
            <View style={styles.qrSvgFrame}>
              <Svg width={50} height={50} viewBox="0 0 24 24">
                <Rect x="2" y="2" width="7" height="7" rx="1.5" fill="#4A3728" />
                <Rect x="3.8" y="3.8" width="3.4" height="3.4" rx="0.7" fill="#FFFFFF" />
                <Rect x="15" y="2" width="7" height="7" rx="1.5" fill="#4A3728" />
                <Rect x="16.8" y="3.8" width="3.4" height="3.4" rx="0.7" fill="#FFFFFF" />
                <Rect x="2" y="15" width="7" height="7" rx="1.5" fill="#4A3728" />
                <Rect x="3.8" y="16.8" width="3.4" height="3.4" rx="0.7" fill="#FFFFFF" />
                <Rect x="11" y="11" width="3" height="3" rx="0.8" fill="#FF8A7A" />
                <Rect x="15" y="12" width="3" height="3" rx="0.6" fill="#4A3728" />
                <Rect x="12" y="17" width="4" height="4" rx="0.8" fill="#4A3728" />
                <Rect x="18" y="17" width="4" height="4" rx="0.8" fill="#5EC2B7" />
              </Svg>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.qrCodeText}>{pet.qrTagCode}</Text>
              <Text style={styles.qrDesc} numberOfLines={2}>
                Quét vòng cổ mở trang liên hệ Ba Mẹ &amp; gửi định vị GPS 1 chạm.
              </Text>
            </View>
          </View>

          {pet.allergies.length > 0 ? (
            <View style={styles.allergyAlert}>
              <PetVectorIcon name="sos-shield" size={16} />
              <Text style={styles.allergyAlertText} numberOfLines={1}>
                Dị ứng cần tránh: {pet.allergies.map((a) => a.allergenName).join(', ')}
              </Text>
            </View>
          ) : (
            <View style={styles.safeHealthBox}>
              <PetVectorIcon name="vaccine-hero" size={16} />
              <Text style={styles.safeHealthText}>Không có dị ứng thức ăn/thuốc nghiêm trọng</Text>
            </View>
          )}

          <Text style={styles.familyFooter} numberOfLines={1}>
            Gia đình: {pet.ownerName}
            {pet.coOwners.length > 0
              ? ` & ${pet.coOwners.map((c) => c.relationLabel).join(', ')}`
              : ''}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  absFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  wrapper: {
    height: 256,
  },
  cardShadowWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 28,
    shadowColor: '#B8876E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 6,
  },
  cardFace: {
    flex: 1,
    borderRadius: 28,
    padding: 17,
    borderWidth: 2,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  frontBorder: {
    borderColor: '#FFFFFF',
  },
  backBorder: {
    borderColor: '#B7EBE4',
  },
  hologramBand: {
    position: 'absolute',
    top: -60,
    bottom: -60,
    left: '15%',
    width: 150,
  },
  topHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  idCardHeader: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.5,
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  idCardHeaderBack: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.4,
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  flipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.88)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  flipHint: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10.5,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  earAvatarFrame: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FFD6CE',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  portraitImg: {
    width: 66,
    height: 66,
    borderRadius: 21,
  },
  cornerCrown: {
    position: 'absolute',
    top: -7,
    right: -6,
    backgroundColor: '#FFF8E1',
    borderRadius: 12,
    padding: 3,
  },
  infoColumn: {
    flex: 1,
    gap: 2,
  },
  petName: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 22,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  breedText: {
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 12.5,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  metaText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11,
    fontWeight: '800',
    color: '#1E7B70',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: 6,
  },
  tagPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#F3E5D8',
  },
  tagText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10.5,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  formulaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F3ECFF',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 13,
  },
  formulaText: {
    flex: 1,
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  qrBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5F5F2',
  },
  qrSvgFrame: {
    padding: 4,
    borderRadius: 12,
    backgroundColor: '#FFFBF5',
  },
  qrCodeText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  qrDesc: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  allergyAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFE8EC',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 13,
  },
  allergyAlertText: {
    flex: 1,
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11.5,
    fontWeight: '800',
    color: '#D93B4E',
  },
  safeHealthBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E5F8F5',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 13,
  },
  safeHealthText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11.5,
    fontWeight: '800',
    color: '#1E7B70',
  },
  familyFooter: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
});
