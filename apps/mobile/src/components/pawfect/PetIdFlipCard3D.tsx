import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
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
import { PawfectLogoMark, PetVectorIcon } from './PetBrandIcons';

interface PetIdFlipCard3DProps {
  pet: PetCardDto;
}

/**
 * Thẻ Căn Cước Thú Cưng 3D Ánh Kim Hologram Theo Cảm Biến Con Quay Hồi Chuyển (Gyroscope Foil Card):
 * - Nghiêng iPhone -> Thẻ nghiêng 3D nhẹ & dải ánh sáng Hologram 7 màu trượt trên bề mặt thẻ
 * - Chạm -> Lật 3D 180 độ sang Mặt Sau xem mã Vòng cổ QR Vector & Y tế khẩn cấp
 */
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

  return (
    <Pressable onPress={handleFlip} style={styles.wrapper}>
      {/* MẶT TRƯỚC: CĂN CƯỚC HOLOGRAM 3D CAO CẤP */}
      <Animated.View style={[styles.cardShadowWrap, frontAnimatedStyle]}>
        <LinearGradient
          colors={['#FFF5EF', '#FFFFFF', '#F5EEFF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.cardFace, styles.frontBorder]}
        >
          {/* Dải Ánh Kim Hologram 7 Màu Trượt Theo Nghiêng Máy iPhone */}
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
              <PawfectLogoMark size={24} />
              <Text style={styles.idCardHeader}>PAWFECT CITIZEN ID • HOLOGRAM</Text>
            </View>
            <View style={styles.flipPill}>
              <PetVectorIcon name="gyro-tilt" size={13} color={PAWFECT_THEME.colors.primaryPeachHover} />
              <Text style={styles.flipHint}>Lật mặt sau</Text>
            </View>
          </View>

          <View style={styles.profileRow}>
            <View style={styles.earAvatarFrame}>
              <PetVectorIcon
                name={pet.species === PetSpecies.CAT ? 'cat-face' : 'dog-face'}
                size={44}
                color={PAWFECT_THEME.colors.textCocoa}
                secondaryColor={PAWFECT_THEME.colors.primaryPeachPaw}
              />
              <View style={styles.cornerCrown}>
                <PetVectorIcon name="royal-crown" size={18} />
              </View>
            </View>

            <View style={styles.infoColumn}>
              <Text style={styles.petName}>{pet.name}</Text>
              <Text style={styles.breedText}>
                {pet.breed} • {pet.weightKg} kg
              </Text>
              <Text style={styles.metaText}>
                {pet.isNeutered ? 'Đã triệt sản' : 'Chưa triệt sản'} • Lông {pet.coatLength}
              </Text>
            </View>
          </View>

          <View style={styles.tagsRow}>
            {pet.personalityTags.map((tag) => (
              <View key={tag} style={styles.tagPill}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>

          {pet.preferredStyleSummary && (
            <View style={styles.formulaBanner}>
              <PetVectorIcon name="spa-scissors" size={15} color="#6D48C7" secondaryColor="#B892FF" />
              <Text style={styles.formulaText} numberOfLines={1}>
                {pet.preferredStyleSummary}
              </Text>
            </View>
          )}
        </LinearGradient>
      </Animated.View>

      {/* MẶT SAU: MÃ VÒNG CỔ QR VECTOR CHỐNG THẤT LẠC & CẢNH BÁO DỊ ỨNG */}
      <Animated.View style={[styles.cardShadowWrap, backAnimatedStyle]}>
        <LinearGradient
          colors={['#E9FAF7', '#FFFDF9', '#FFEFE9']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.cardFace, styles.backBorder]}
        >
          <View style={styles.topHeaderRow}>
            <View style={styles.brandBadgeRow}>
              <PetVectorIcon name="pet-id-collar" size={18} color={PAWFECT_THEME.colors.secondaryMintDark} />
              <Text style={styles.idCardHeaderBack}>SMART QR COLLAR • CHỐNG THẤT LẠC</Text>
            </View>
            <Text style={styles.flipHint}>Lật mặt trước</Text>
          </View>

          <View style={styles.qrBox}>
            {/* Ma trận QR Vector sắc nét */}
            <View style={styles.qrSvgFrame}>
              <Svg width={52} height={52} viewBox="0 0 24 24">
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
              <Text style={styles.qrDesc}>
                Quét mã vòng cổ mở trang khẩn cấp liên hệ Ba Mẹ & gửi định vị GPS 1 chạm.
              </Text>
            </View>
          </View>

          {pet.allergies.length > 0 ? (
            <View style={styles.allergyAlert}>
              <PetVectorIcon name="sos-shield" size={16} />
              <Text style={styles.allergyAlertText}>
                Dị ứng cần tránh: {pet.allergies.map((a) => a.allergenName).join(', ')}
              </Text>
            </View>
          ) : (
            <View style={styles.safeHealthBox}>
              <PetVectorIcon name="vaccine-hero" size={16} />
              <Text style={styles.safeHealthText}>Không có dị ứng thức ăn/thuốc nghiêm trọng</Text>
            </View>
          )}

          <Text style={styles.familyFooter}>
            Gia đình đồng sở hữu: {pet.ownerName}
            {pet.coOwners.length > 0
              ? ` & ${pet.coOwners.map((c) => c.relationLabel).join(', ')}`
              : ''}
          </Text>
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    height: 242,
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
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 6,
  },
  cardFace: {
    flex: 1,
    borderRadius: 28,
    padding: 18,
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
    gap: 7,
  },
  idCardHeader: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.4,
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  idCardHeaderBack: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.4,
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  flipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  flipHint: {
    fontSize: 10.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textLatte,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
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
  cornerCrown: {
    position: 'absolute',
    top: -8,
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
    fontSize: 22,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  breedText: {
    fontSize: 13,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textLatte,
  },
  metaText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#F3E5D8',
  },
  tagText: {
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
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
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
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
    fontSize: 14,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  qrDesc: {
    fontSize: 11,
    color: PAWFECT_THEME.colors.textLatte,
    marginTop: 2,
    lineHeight: 15,
  },
  allergyAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: PAWFECT_THEME.colors.dangerBerrySoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 13,
  },
  allergyAlertText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.dangerBerryNose,
  },
  safeHealthBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 13,
  },
  safeHealthText: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  familyFooter: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
});
