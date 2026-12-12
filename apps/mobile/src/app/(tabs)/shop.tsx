import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  buildVietQrTransferPayload,
  calculateOrderPricingPreview,
  evaluateProductSafetyForPet,
  OrderFulfillmentType,
  PAWFECT_THEME,
  PetSafetyMatchStatus,
} from '@pawfect/shared';
import { BoneAndPawConfetti } from '@/components/pawfect/BoneAndPawConfetti';
import { ChubbyCard } from '@/components/pawfect/ChubbyCard';
import { JellyPawButton } from '@/components/pawfect/JellyPawButton';
import { PetBubbleSwitcher } from '@/components/pawfect/PetBubbleSwitcher';
import { SmartPantryBowlWidget } from '@/components/pawfect/SmartPantryBowlWidget';
import { usePawfectMobile } from '@/context/PawfectAppContext';

export default function SmartPetShopTab() {
  const {
    pets,
    selectedPet,
    selectPet,
    activeMedicalRecord,
    shopProducts,
    cart,
    fulfillmentMode,
    setFulfillmentMode,
    activeSmartPantryBowl,
    addToShopCart,
    clearShopCart,
    placeShopOrderAndRefillBowl,
    oneTapRefillSmartPantry,
  } = usePawfectMobile();

  const [confettiKey, setConfettiKey] = useState(0);
  const [orderSuccessToast, setOrderSuccessToast] = useState<string | null>(null);

  const petAllergens = selectedPet.allergies.map((a) => a.allergenName);
  const vetSkus =
    activeMedicalRecord.petId === selectedPet.id
      ? activeMedicalRecord.recommendedProductIds
      : [];

  // Đánh giá an toàn & sắp xếp kệ hàng tự động theo đúng bé thú cưng đang chọn!
  const evaluatedProducts = shopProducts
    .map((prod) => ({
      ...prod,
      safety: evaluateProductSafetyForPet({
        petName: selectedPet.name,
        petSpecies: selectedPet.species,
        petWeightKg: selectedPet.weightKg,
        petAllergenNames: petAllergens,
        vetRecommendedSkusOrIds: vetSkus,
        product: prod,
      }),
    }))
    .filter((p) => p.safety.status !== PetSafetyMatchStatus.SPECIES_MISMATCH)
    .sort((a, b) => {
      const rank = {
        [PetSafetyMatchStatus.VET_RECOMMENDED]: 1,
        [PetSafetyMatchStatus.SAFE_MATCH]: 2,
        [PetSafetyMatchStatus.SPECIES_MISMATCH]: 3,
        [PetSafetyMatchStatus.ALLERGY_WARNING]: 4,
      };
      return rank[a.safety.status] - rank[b.safety.status];
    });

  const subtotalVnd = cart.reduce((sum, item) => sum + item.product.effectivePriceVnd * item.qty, 0);
  const pricing = calculateOrderPricingPreview({
    subtotalVnd,
    fulfillmentType: fulfillmentMode,
  });

  const vietQr = buildVietQrTransferPayload({
    amountVnd: pricing.totalVnd,
    orderCode: 'PAWSHOP01',
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <BoneAndPawConfetti triggerKey={confettiKey} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.pageTitle}>🥣 Cửa Hàng Thông Minh Cho {selectedPet.name}</Text>
        <Text style={styles.subtitle}>
          Tự động gắn nhãn Bác sĩ khuyên dùng & chặn cảnh báo đỏ với mọi thành phần gây dị ứng cho{' '}
          {selectedPet.name}!
        </Text>

        {/* Chuyển đổi nhanh thú cưng để thấy kệ hàng biến đổi tức thì */}
        <PetBubbleSwitcher pets={pets} selectedPetId={selectedPet.id} onSelect={selectPet} />

        {/* Widget Bát Ăn Thông Minh Đếm Ngược Ngày Hết Hạt (Smart Pantry 60fps) */}
        <SmartPantryBowlWidget
          bowl={activeSmartPantryBowl}
          onOneTapRefill={() => {
            oneTapRefillSmartPantry();
            setConfettiKey((k) => k + 1);
            setOrderSuccessToast(
              `🥣 Đã đổ đầy 100% bát hạt Smart Pantry và thêm 1 bao mới vào giỏ hàng của ${selectedPet.name}!`,
            );
          }}
        />

        {orderSuccessToast && (
          <View style={styles.toastBox}>
            <Text style={styles.toastText}>{orderSuccessToast}</Text>
          </View>
        )}

        {/* Kệ Hàng Cá Nhân Hóa Theo Pet ID */}
        <View style={styles.shelfList}>
          {evaluatedProducts.map((prod) => {
            const isAllergyDanger =
              prod.safety.status === PetSafetyMatchStatus.ALLERGY_WARNING;
            const isVetPick =
              prod.safety.status === PetSafetyMatchStatus.VET_RECOMMENDED;

            return (
              <ChubbyCard
                key={prod.id}
                backgroundColor={isAllergyDanger ? '#FFF5F6' : '#FFFFFF'}
                style={
                  isAllergyDanger
                    ? { borderColor: PAWFECT_THEME.colors.dangerBerryNose, borderWidth: 2 }
                    : isVetPick
                      ? { borderColor: PAWFECT_THEME.colors.secondaryMintBubble, borderWidth: 2 }
                      : undefined
                }
              >
                {/* Huy hiệu An toàn / Bác sĩ khuyên dùng / Cảnh báo đỏ Dị ứng */}
                <View
                  style={[
                    styles.safetyBadge,
                    isAllergyDanger
                      ? styles.badgeDanger
                      : isVetPick
                        ? styles.badgeVet
                        : styles.badgeSafe,
                  ]}
                >
                  <Text
                    style={[
                      styles.safetyBadgeText,
                      isAllergyDanger
                        ? styles.badgeDangerText
                        : isVetPick
                          ? styles.badgeVetText
                          : styles.badgeSafeText,
                    ]}
                  >
                    {prod.safety.badgeLabelVi}
                  </Text>
                </View>

                <Text style={styles.prodName}>
                  {prod.categoryEmoji} {prod.name}
                </Text>
                <Text style={styles.prodMeta}>
                  {prod.brand} • Thành phần: {prod.ingredients.join(', ')}
                </Text>
                {prod.safety.estimatedFeedingDays && (
                  <Text style={styles.feedingDays}>
                    🥣 Với cân nặng {selectedPet.weightKg}kg, bao này đủ cho {selectedPet.name} dùng
                    khoảng ~{prod.safety.estimatedFeedingDays} ngày
                  </Text>
                )}

                <View style={styles.priceActionRow}>
                  <Text style={styles.priceText}>
                    {prod.effectivePriceVnd.toLocaleString('vi-VN')}đ
                  </Text>

                  {isAllergyDanger ? (
                    <View style={styles.blockedBtn}>
                      <Text style={styles.blockedBtnText}>🚫 Đã chặn dị ứng</Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => addToShopCart(prod)}
                      style={styles.addCartBtn}
                    >
                      <Text style={styles.addCartBtnText}>+ Thêm vào giỏ</Text>
                    </Pressable>
                  )}
                </View>
              </ChubbyCard>
            );
          })}
        </View>

        {/* GIỎ HÀNG, CHẾ ĐỘ GOM ĐƠN ĐÓN BÉ SPA (-5%) & THANH TOÁN VIETQR */}
        {cart.length > 0 && (
          <ChubbyCard backgroundColor={PAWFECT_THEME.colors.backgroundSoftApricot}>
            <View style={styles.priceActionRow}>
              <Text style={styles.cartTitle}>🛒 Giỏ Hàng Của {selectedPet.name}</Text>
              <Pressable onPress={clearShopCart}>
                <Text style={styles.clearText}>Xóa giỏ</Text>
              </Pressable>
            </View>

            {cart.map((c) => (
              <View key={c.product.id} style={styles.cartItemRow}>
                <Text style={styles.cartItemName}>
                  {c.qty}x {c.product.name}
                </Text>
                <Text style={styles.cartItemPrice}>
                  {(c.product.effectivePriceVnd * c.qty).toLocaleString('vi-VN')}đ
                </Text>
              </View>
            ))}

            {/* Chọn phương thức nhận hàng: Gom đón bé Spa (-5% + 0đ ship) vs Giao tận nhà */}
            <View style={styles.fulfillmentToggle}>
              <Pressable
                onPress={() => setFulfillmentMode(OrderFulfillmentType.SPA_PICKUP_BUNDLE)}
                style={[
                  styles.modeOption,
                  fulfillmentMode === OrderFulfillmentType.SPA_PICKUP_BUNDLE
                    ? styles.modeOptionActive
                    : undefined,
                ]}
              >
                <Text style={styles.modeTitle}>🛁 Nhận ở quầy lúc đón bé Spa</Text>
                <Text style={styles.modePerks}>⚡ Giảm ngay 5% + 0đ phí ship!</Text>
              </Pressable>

              <Pressable
                onPress={() => setFulfillmentMode(OrderFulfillmentType.HOME_DELIVERY)}
                style={[
                  styles.modeOption,
                  fulfillmentMode === OrderFulfillmentType.HOME_DELIVERY
                    ? styles.modeOptionActive
                    : undefined,
                ]}
              >
                <Text style={styles.modeTitle}>🛵 Giao tận nhà trong 2h</Text>
                <Text style={styles.modePerks}>Miễn ship cho đơn từ 400k</Text>
              </Pressable>
            </View>

            {/* Khung Thanh Toán VietQR Động */}
            <View style={styles.vietQrBox}>
              <Text style={styles.vietQrHeadline}>▣ MÃ THANH TOÁN VIETQR TỰ ĐỘNG ▣</Text>
              <Text style={styles.vietQrCodeLine}>
                Nội dung CK: {vietQr.transferContent} • Ngân hàng {vietQr.bankId}
              </Text>
              {pricing.discountVnd > 0 && (
                <Text style={styles.discountSaved}>
                  ✨ Đã giảm 5% gom đơn đón bé: -{pricing.discountVnd.toLocaleString('vi-VN')}đ
                </Text>
              )}
              <Text style={styles.totalPayText}>
                Tổng thanh toán: {pricing.totalVnd.toLocaleString('vi-VN')}đ
              </Text>
            </View>

            <JellyPawButton
              emoji="🐾"
              label="Xác Nhận Đặt Hàng & Đổ Đầy Bát Smart Pantry"
              onPress={async () => {
                const { orderCode, earnedCoins } = await placeShopOrderAndRefillBowl();
                setConfettiKey((k) => k + 1);
                setOrderSuccessToast(
                  `🎉 Đặt thành công mã đơn ${orderCode}! Lễ tân sẽ gói sẵn túi quà và bạn nhận được +${earnedCoins} Paw Coins!`,
                );
              }}
            />
          </ChubbyCard>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
  },
  content: {
    padding: 18,
    paddingBottom: 112,
    gap: 14,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  subtitle: {
    fontSize: 12.5,
    color: PAWFECT_THEME.colors.textLatte,
    lineHeight: 18,
  },
  toastBox: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.secondaryMintBubble,
  },
  toastText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
    lineHeight: 18,
  },
  shelfList: {
    gap: 12,
  },
  safetyBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: PAWFECT_THEME.radii.pill,
    marginBottom: 8,
  },
  badgeVet: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
  },
  badgeSafe: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
  },
  badgeDanger: {
    backgroundColor: PAWFECT_THEME.colors.dangerBerrySoft,
  },
  safetyBadgeText: {
    fontSize: 11,
    fontWeight: '900',
  },
  badgeVetText: {
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  badgeSafeText: {
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  badgeDangerText: {
    color: PAWFECT_THEME.colors.dangerBerryNose,
  },
  prodName: {
    fontSize: 15,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  prodMeta: {
    marginTop: 4,
    fontSize: 12,
    color: PAWFECT_THEME.colors.textLatte,
  },
  feedingDays: {
    marginTop: 5,
    fontSize: 11.5,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  priceActionRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceText: {
    fontSize: 16,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  addCartBtn: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: PAWFECT_THEME.radii.pill,
  },
  addCartBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  blockedBtn: {
    backgroundColor: PAWFECT_THEME.colors.dangerBerrySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: PAWFECT_THEME.radii.pill,
  },
  blockedBtnText: {
    color: PAWFECT_THEME.colors.dangerBerryNose,
    fontSize: 11.5,
    fontWeight: '900',
  },
  cartTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.dangerBerryNose,
  },
  cartItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 8,
  },
  cartItemName: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  cartItemPrice: {
    fontSize: 12.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  fulfillmentToggle: {
    marginTop: 12,
    gap: 8,
  },
  modeOption: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  modeOptionActive: {
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
  },
  modeTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  modePerks: {
    fontSize: 11,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  vietQrBox: {
    marginVertical: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: PAWFECT_THEME.colors.secondaryMintBubble,
    alignItems: 'center',
    gap: 3,
  },
  vietQrHeadline: {
    fontSize: 11.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  vietQrCodeLine: {
    fontSize: 11.5,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  discountSaved: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  totalPayText: {
    fontSize: 16,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    marginTop: 2,
  },
});
