import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { PAWFECT_THEME, PetCardDto, PetSpecies } from '@pawfect/shared';

interface PetIdFlipCard3DProps {
  pet: PetCardDto;
}

/**
 * Thẻ Căn Cước Thú Cưng Lật 3D 2 Mặt (3D Flip Pet ID Card - 60fps Reanimated):
 * - Mặt trước: Khung Avatar tai mèo/tai cún + phụ kiện huy hiệu, thông tin cơ bản & tính cách
 * - Mặt sau: Mã Vòng cổ QR chống thất lạc, cảnh báo dị ứng đỏ & danh sách "Ba Mẹ Cùng Chăm"
 */
export function PetIdFlipCard3D({ pet }: PetIdFlipCard3DProps) {
  const spin = useSharedValue(0);

  const handleFlip = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    spin.value = withTiming(spin.value === 0 ? 1 : 0, {
      duration: PAWFECT_THEME.motion.cardFlipDurationMs,
    });
  };

  const frontAnimatedStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(spin.value, [0, 1], [0, 180]);
    return {
      transform: [{ perspective: 1100 }, { rotateY: `${rotateY}deg` }],
      backfaceVisibility: 'hidden',
    };
  });

  const backAnimatedStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(spin.value, [0, 1], [180, 360]);
    return {
      transform: [{ perspective: 1100 }, { rotateY: `${rotateY}deg` }],
      backfaceVisibility: 'hidden',
    };
  });

  const speciesEmoji = pet.species === PetSpecies.CAT ? '🐱' : '🐶';
  const badgeEmoji = pet.unlockedBadges[0]?.iconEmoji || '🐾';

  return (
    <Pressable onPress={handleFlip} style={styles.wrapper}>
      {/* MẶT TRƯỚC: CĂN CƯỚC CÔNG DÂN THÚ CƯNG */}
      <Animated.View style={[styles.cardFace, styles.frontCard, frontAnimatedStyle]}>
        <View style={styles.topHeaderRow}>
          <Text style={styles.idCardHeader}>🪪 THẺ CĂN CƯỚC THÚ CƯNG • PAWFECT ID</Text>
          <Text style={styles.flipHint}>🔄 Chạm để lật xem QR</Text>
        </View>

        <View style={styles.profileRow}>
          <View style={styles.earAvatarFrame}>
            <Text style={styles.avatarMainEmoji}>{speciesEmoji}</Text>
            <Text style={styles.avatarCornerBadge}>{badgeEmoji}</Text>
          </View>

          <View style={styles.infoColumn}>
            <Text style={styles.petName}>{pet.name}</Text>
            <Text style={styles.breedText}>
              {pet.breed} • {pet.weightKg} kg
            </Text>
            <Text style={styles.metaText}>
              {pet.isNeutered ? '✅ Đã triệt sản' : '🌱 Chưa triệt sản'} • Lông {pet.coatLength}
            </Text>
          </View>
        </View>

        <View style={styles.tagsRow}>
          {pet.personalityTags.map((tag) => (
            <View key={tag} style={styles.tagPill}>
              <Text style={styles.tagText}>✨ {tag}</Text>
            </View>
          ))}
        </View>

        {pet.preferredStyleSummary && (
          <View style={styles.formulaBanner}>
            <Text style={styles.formulaText}>✂️ {pet.preferredStyleSummary}</Text>
          </View>
        )}
      </Animated.View>

      {/* MẶT SAU: VÒNG CỔ QR CHỐNG THẤT LẠC & Y TẾ KHẨN CẤP */}
      <Animated.View style={[styles.cardFace, styles.backCard, backAnimatedStyle]}>
        <View style={styles.topHeaderRow}>
          <Text style={styles.idCardHeaderBack}>🏷️ MẶT SAU • VÒNG CỔ QR CHỐNG LẠC</Text>
          <Text style={styles.flipHint}>🔄 Lật lại mặt trước</Text>
        </View>

        <View style={styles.qrBox}>
          <Text style={styles.qrVisual}>▣ QR ▣</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.qrCodeText}>{pet.qrTagCode}</Text>
            <Text style={styles.qrDesc}>
              Người nhặt được quét mã sẽ thấy SĐT Ba Mẹ & nút gửi định vị GPS khẩn cấp.
            </Text>
          </View>
        </View>

        {pet.allergies.length > 0 ? (
          <View style={styles.allergyAlert}>
            <Text style={styles.allergyAlertText}>
              🚨 Dị ứng: {pet.allergies.map((a) => a.allergenName).join(', ')}
            </Text>
          </View>
        ) : (
          <View style={styles.safeHealthBox}>
            <Text style={styles.safeHealthText}>💚 Không có dị ứng thức ăn/thuốc nghiêm trọng</Text>
          </View>
        )}

        <Text style={styles.familyFooter}>
          👨‍👩‍👧 Ba Mẹ Cùng Chăm: {pet.ownerName}
          {pet.coOwners.length > 0
            ? ` & ${pet.coOwners.map((c) => c.relationLabel).join(', ')}`
            : ''}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    height: 235,
  },
  cardFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: PAWFECT_THEME.radii.heroCard,
    padding: 18,
    borderWidth: 2,
    justifyContent: 'space-between',
    shadowColor: PAWFECT_THEME.colors.textCocoa,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  frontCard: {
    backgroundColor: '#FFFFFF',
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  backCard: {
    backgroundColor: PAWFECT_THEME.colors.backgroundSoftApricot,
    borderColor: PAWFECT_THEME.colors.secondaryMintBubble,
  },
  topHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  idCardHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  idCardHeaderBack: {
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  flipHint: {
    fontSize: 11,
    fontWeight: '700',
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
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: PAWFECT_THEME.colors.accentButterBiscuit,
  },
  avatarMainEmoji: {
    fontSize: 36,
  },
  avatarCornerBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    fontSize: 18,
  },
  infoColumn: {
    flex: 1,
    gap: 3,
  },
  petName: {
    fontSize: 22,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  breedText: {
    fontSize: 14,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textLatte,
  },
  metaText: {
    fontSize: 12,
    color: PAWFECT_THEME.colors.secondaryMintDark,
    fontWeight: '700',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagPill: {
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: PAWFECT_THEME.radii.pill,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  formulaBanner: {
    backgroundColor: PAWFECT_THEME.colors.accentLavenderSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  formulaText: {
    fontSize: 11,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  qrBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  qrVisual: {
    fontSize: 16,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  qrCodeText: {
    fontSize: 15,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  qrDesc: {
    marginTop: 2,
    fontSize: 11,
    color: PAWFECT_THEME.colors.textLatte,
    lineHeight: 15,
  },
  allergyAlert: {
    backgroundColor: PAWFECT_THEME.colors.dangerBerrySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  allergyAlertText: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.dangerBerryNose,
  },
  safeHealthBox: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  safeHealthText: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  familyFooter: {
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
});
