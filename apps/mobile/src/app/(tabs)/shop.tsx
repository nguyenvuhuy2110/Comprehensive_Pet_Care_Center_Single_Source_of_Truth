import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  calculateOrderPricingPreview,
  evaluateProductSafetyForPet,
  OrderFulfillmentType,
  PAWFECT_THEME,
  PetSafetyMatchStatus,
  ProductCategoryType,
} from '@pawfect/shared';
import { BoneAndPawConfetti } from '@/components/pawfect/BoneAndPawConfetti';
import { PetIconName, PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { PetBubbleSwitcher } from '@/components/pawfect/PetBubbleSwitcher';
import { usePawfectMobile } from '@/context/PawfectAppContext';

/**
 * Kệ Hàng Smart Pet Shop Lưới 2 Cột Hiện Đại + Ngăn Kéo Giỏ Hàng Bottom Sheet:
 * - Gọn thoáng chuẩn iOS E-commerce (không còn nhồi nhét dài lê thê)
 * - Tự động lấy Địa chỉ giao hàng mặc định từ Sổ Địa Chỉ Khách Hàng đã lưu
 * - Bộ lọc an toàn & chặn đỏ món ăn gây dị ứng riêng cho từng bé
 */
export default function SmartPetShopGridTab() {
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
    savedAddresses,
    addToShopCart,
    clearShopCart,
    placeShopOrderAndRefillBowl,
    oneTapRefillSmartPantry,
  } = usePawfectMobile();

  const [searchQuery, setSearchQuery] = useState('');
  const [showCartSheet, setShowCartSheet] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const defaultAddress =
    savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null;

  const petAllergens = selectedPet.allergies.map((a) => a.allergenName);
  const vetSkus =
    activeMedicalRecord.petId === selectedPet.id
      ? activeMedicalRecord.recommendedProductIds
      : [];

  const evaluatedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shopProducts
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
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q))
      .sort((a, b) => {
        const rank = {
          [PetSafetyMatchStatus.VET_RECOMMENDED]: 1,
          [PetSafetyMatchStatus.SAFE_MATCH]: 2,
          [PetSafetyMatchStatus.SPECIES_MISMATCH]: 3,
          [PetSafetyMatchStatus.ALLERGY_WARNING]: 4,
        };
        return rank[a.safety.status] - rank[b.safety.status];
      });
  }, [shopProducts, selectedPet, petAllergens, vetSkus, searchQuery]);

  const totalCartItems = cart.reduce((acc, c) => acc + c.qty, 0);
  const subtotalVnd = cart.reduce(
    (sum, item) => sum + item.product.effectivePriceVnd * item.qty,
    0,
  );
  const pricing = calculateOrderPricingPreview({
    subtotalVnd,
    fulfillmentType: fulfillmentMode,
  });

  function resolveProductVisual(catType: ProductCategoryType): {
    icon: PetIconName;
    bg: string;
    accent: string;
  } {
    switch (catType) {
      case ProductCategoryType.CAT_LITTER:
        return { icon: 'bath-tub', bg: '#EAF8F5', accent: '#49B3A7' };
      case ProductCategoryType.TREATS_SNACKS:
      case ProductCategoryType.WET_FOOD_PATE:
        return { icon: 'treat-salmon', bg: '#FFEEE9', accent: '#FF8A7A' };
      case ProductCategoryType.VET_PRESCRIPTION_DIET:
        return { icon: 'vaccine-hero', bg: '#E6F8F5', accent: '#238C80' };
      default:
        return { icon: 'pet-bowl', bg: '#FFF6DE', accent: '#E0A224' };
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <BoneAndPawConfetti triggerKey={confettiKey} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Header + Nút Giỏ hàng nổi góc trên */}
        <View style={styles.topRow}>
          <View>
            <Text style={styles.pageTitle}>Cửa hàng cho {selectedPet.name}</Text>
            <Text style={styles.pageSub}>Đã bật bộ lọc chống dị ứng theo Pet ID</Text>
          </View>

          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setShowCartSheet(true);
            }}
            style={styles.cartHeaderBtn}
          >
            <PetVectorIcon name="pet-bowl" size={19} />
            <Text style={styles.cartHeaderText}>Giỏ ({totalCartItems})</Text>
          </Pressable>
        </View>

        <PetBubbleSwitcher pets={pets} selectedPetId={selectedPet.id} onSelect={selectPet} />

        {/* Thanh tìm kiếm bo tròn gọn sạch */}
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={`Tìm hạt, súp thưởng, cát cho ${selectedPet.name}...`}
          placeholderTextColor="#B59E8D"
          style={styles.searchBar}
        />

        {/* Thanh Trạng Thái Bát Hạt Smart Pantry Gọn Mảnh */}
        <View style={styles.pantryBanner}>
          <View style={styles.pantryIconWrap}>
            <PetVectorIcon name="pet-bowl" size={22} color="#8F5F00" secondaryColor="#FFC857" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.pantryTitle}>
              Tủ hạt còn {activeSmartPantryBowl.daysLeft} ngày ({activeSmartPantryBowl.fillPercent}%)
            </Text>
            <Text style={styles.pantrySub} numberOfLines={1}>
              {activeSmartPantryBowl.productName}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              oneTapRefillSmartPantry();
              setToast(`Đã đổ đầy tủ hạt & thêm bao mới vào giỏ của ${selectedPet.name}!`);
            }}
            style={styles.refillBtn}
          >
            <Text style={styles.refillBtnText}>Đặt lại</Text>
          </Pressable>
        </View>

        {toast && (
          <View style={styles.toastPill}>
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        )}

        {/* LƯỚI KỆ HÀNG 2 CỘT CHUẨN THƯƠNG MẠI ĐIỆN TỬ HIỆN ĐẠI */}
        <View style={styles.twoColGrid}>
          {evaluatedProducts.map((prod) => {
            const isDanger = prod.safety.status === PetSafetyMatchStatus.ALLERGY_WARNING;
            const isVet = prod.safety.status === PetSafetyMatchStatus.VET_RECOMMENDED;
            const visual = resolveProductVisual(prod.categoryType);

            return (
              <View
                key={prod.id}
                style={[
                  styles.productTile,
                  isDanger ? styles.tileDanger : isVet ? styles.tileVet : null,
                ]}
              >
                {/* Khung Hình Minh Họa Sản Phẩm Sạch Đẹp */}
                <View style={[styles.productArtBox, { backgroundColor: visual.bg }]}>
                  <PetVectorIcon
                    name={visual.icon}
                    size={42}
                    color={PAWFECT_THEME.colors.textCocoa}
                    secondaryColor={visual.accent}
                  />
                  <View
                    style={[
                      styles.safetyTagFloating,
                      isDanger
                        ? { backgroundColor: '#FFE5E8' }
                        : isVet
                          ? { backgroundColor: '#DDF6F1' }
                          : { backgroundColor: '#FFFFFF' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.safetyTagText,
                        isDanger
                          ? { color: '#D93B4E' }
                          : isVet
                            ? { color: '#1E7B70' }
                            : { color: PAWFECT_THEME.colors.textCocoa },
                      ]}
                    >
                      {isDanger ? 'Dị ứng!' : isVet ? 'BS Khuyên' : 'An toàn'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.brandLabel}>{prod.brand}</Text>
                <Text style={styles.productName} numberOfLines={2}>
                  {prod.name}
                </Text>

                {isDanger ? (
                  <Text style={styles.dangerReason} numberOfLines={2}>
                    Chứa {prod.safety.matchedAllergens.join(', ')}
                  </Text>
                ) : prod.safety.estimatedFeedingDays ? (
                  <Text style={styles.feedDaysHint}>
                    Đủ ăn ~{prod.safety.estimatedFeedingDays} ngày
                  </Text>
                ) : null}

                <View style={styles.priceAddRow}>
                  <Text style={styles.priceText}>
                    {prod.effectivePriceVnd.toLocaleString('vi-VN')}đ
                  </Text>
                  <Pressable
                    disabled={isDanger}
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      addToShopCart(prod);
                    }}
                    style={[styles.plusBtn, isDanger ? styles.plusBtnDisabled : null]}
                  >
                    <Text style={styles.plusBtnText}>{isDanger ? '×' : '+'}</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* THANH NỔI XEM GIỎ HÀNG KHI CÓ MÓN ĐÃ CHỌN */}
      {totalCartItems > 0 && !showCartSheet && (
        <Pressable
          onPress={() => setShowCartSheet(true)}
          style={styles.floatingCheckoutBar}
        >
          <Text style={styles.floatingCheckoutLeft}>
            {totalCartItems} món • {pricing.totalVnd.toLocaleString('vi-VN')}đ
          </Text>
          <Text style={styles.floatingCheckoutRight}>Thanh toán →</Text>
        </Pressable>
      )}

      {/* NGĂN KÉO GIỎ HÀNG & ĐỊA CHỈ GIAO HÀNG ĐÃ LƯU (BOTTOM SHEET MODAL) */}
      <Modal
        visible={showCartSheet}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCartSheet(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>Giỏ hàng của {selectedPet.name}</Text>
              <Pressable onPress={() => setShowCartSheet(false)}>
                <Text style={styles.closeText}>Đóng</Text>
              </Pressable>
            </View>

            {cart.length === 0 ? (
              <Text style={styles.emptyCartText}>
                Giỏ hàng đang trống. Chạm dấu + trên sản phẩm an toàn để thêm nhé!
              </Text>
            ) : (
              <>
                {/* Chọn Nhận lúc đón bé Spa (-5%) hoặc Giao về Địa chỉ đã lưu */}
                <View style={styles.fulfillmentSwitch}>
                  <Pressable
                    onPress={() => setFulfillmentMode(OrderFulfillmentType.SPA_PICKUP_BUNDLE)}
                    style={[
                      styles.fulfillTab,
                      fulfillmentMode === OrderFulfillmentType.SPA_PICKUP_BUNDLE
                        ? styles.fulfillTabActive
                        : null,
                    ]}
                  >
                    <Text style={styles.fulfillTabTitle}>Nhận lúc đón Spa (-5%)</Text>
                    <Text style={styles.fulfillTabSub}>0đ ship • Gói sẵn ở quầy</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setFulfillmentMode(OrderFulfillmentType.HOME_DELIVERY)}
                    style={[
                      styles.fulfillTab,
                      fulfillmentMode === OrderFulfillmentType.HOME_DELIVERY
                        ? styles.fulfillTabActive
                        : null,
                    ]}
                  >
                    <Text style={styles.fulfillTabTitle}>Giao tận nhà</Text>
                    <Text style={styles.fulfillTabSub}>Từ Sổ địa chỉ đã lưu</Text>
                  </Pressable>
                </View>

                {fulfillmentMode === OrderFulfillmentType.HOME_DELIVERY && defaultAddress && (
                  <View style={styles.savedAddressBox}>
                    <Text style={styles.savedAddrLabel}>
                      Giao tới ({defaultAddress.label}): {defaultAddress.recipientName} •{' '}
                      {defaultAddress.recipientPhone}
                    </Text>
                    <Text style={styles.savedAddrText} numberOfLines={2}>
                      {defaultAddress.fullAddress}, {defaultAddress.city}
                    </Text>
                  </View>
                )}

                <ScrollView style={{ maxHeight: 170 }}>
                  {cart.map((c) => (
                    <View key={c.product.id} style={styles.cartItemRow}>
                      <Text style={styles.cartItemName} numberOfLines={1}>
                        {c.qty}x {c.product.name}
                      </Text>
                      <Text style={styles.cartItemPrice}>
                        {(c.product.effectivePriceVnd * c.qty).toLocaleString('vi-VN')}đ
                      </Text>
                    </View>
                  ))}
                </ScrollView>

                <View style={styles.summaryBlock}>
                  {pricing.discountVnd > 0 && (
                    <View style={styles.sumRow}>
                      <Text style={styles.sumKey}>Ưu đãi gom đơn đón bé (-5%)</Text>
                      <Text style={[styles.sumVal, { color: '#238C80' }]}>
                        -{pricing.discountVnd.toLocaleString('vi-VN')}đ
                      </Text>
                    </View>
                  )}
                  <View style={styles.sumRow}>
                    <Text style={styles.sumTotalKey}>Tổng cộng</Text>
                    <Text style={styles.sumTotalVal}>
                      {pricing.totalVnd.toLocaleString('vi-VN')}đ
                    </Text>
                  </View>
                </View>

                <View style={styles.sheetActionsRow}>
                  <Pressable onPress={clearShopCart} style={styles.clearBtn}>
                    <Text style={styles.clearBtnText}>Xóa giỏ</Text>
                  </Pressable>
                  <Pressable
                    onPress={async () => {
                      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                      const { orderCode, earnedCoins } = await placeShopOrderAndRefillBowl();
                      setShowCartSheet(false);
                      setConfettiKey((k) => k + 1);
                      setToast(`Đặt đơn ${orderCode} thành công! Cộng +${earnedCoins} Paw Coins`);
                    }}
                    style={styles.confirmOrderBtn}
                  >
                    <Text style={styles.confirmOrderText}>Xác nhận đặt hàng</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFBF6',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 140,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    letterSpacing: -0.4,
  },
  pageSub: {
    fontSize: 12.5,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
  },
  cartHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF5D6',
    paddingHorizontal: 13,
    height: 38,
    borderRadius: 19,
  },
  cartHeaderText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  searchBar: {
    height: 46,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE3D7',
    paddingHorizontal: 15,
    fontSize: 13.5,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  pantryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#FFF7E2',
    borderRadius: 22,
    padding: 13,
  },
  pantryIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#FFEBB8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pantryTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  pantrySub: {
    fontSize: 11.5,
    color: PAWFECT_THEME.colors.textLatte,
  },
  refillBtn: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 16,
  },
  refillBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  toastPill: {
    backgroundColor: '#E5F8F5',
    borderRadius: 16,
    padding: 11,
  },
  toastText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E7B70',
    textAlign: 'center',
  },
  twoColGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  productTile: {
    width: '48.2%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#F3E8DD',
    justifyContent: 'space-between',
  },
  tileVet: {
    borderColor: '#AEE8DF',
  },
  tileDanger: {
    borderColor: '#FFC2C9',
    backgroundColor: '#FFF8F9',
  },
  productArtBox: {
    height: 102,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 8,
  },
  safetyTagFloating: {
    position: 'absolute',
    top: 7,
    left: 7,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  safetyTagText: {
    fontSize: 10,
    fontWeight: '900',
  },
  brandLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#A68F7E',
    textTransform: 'uppercase',
  },
  productName: {
    fontSize: 13,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
    lineHeight: 17,
    marginTop: 2,
  },
  feedDaysHint: {
    fontSize: 11,
    fontWeight: '700',
    color: '#238C80',
    marginTop: 4,
  },
  dangerReason: {
    fontSize: 11,
    fontWeight: '800',
    color: '#D93B4E',
    marginTop: 4,
  },
  priceAddRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  priceText: {
    fontSize: 14,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  plusBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusBtnDisabled: {
    backgroundColor: '#E5D8CE',
  },
  plusBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginTop: -1,
  },
  floatingCheckoutBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 98,
    height: 52,
    borderRadius: 26,
    backgroundColor: PAWFECT_THEME.colors.textCocoa,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#4A3728',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  floatingCheckoutLeft: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  floatingCheckoutRight: {
    color: '#FFC857',
    fontSize: 13.5,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(54, 38, 27, 0.36)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: '#FFFDF9',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 22,
    paddingBottom: 36,
    gap: 13,
  },
  sheetHandle: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#E5D8CC',
    alignSelf: 'center',
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  closeText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textLatte,
  },
  emptyCartText: {
    fontSize: 13,
    color: PAWFECT_THEME.colors.textLatte,
    textAlign: 'center',
    paddingVertical: 24,
  },
  fulfillmentSwitch: {
    flexDirection: 'row',
    gap: 8,
  },
  fulfillTab: {
    flex: 1,
    backgroundColor: '#F7EFE6',
    borderRadius: 18,
    padding: 11,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  fulfillTabActive: {
    backgroundColor: '#FFF5F1',
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  fulfillTabTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  fulfillTabSub: {
    fontSize: 10.5,
    color: PAWFECT_THEME.colors.textLatte,
    marginTop: 2,
  },
  savedAddressBox: {
    backgroundColor: '#F3FAF8',
    borderRadius: 16,
    padding: 12,
  },
  savedAddrLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E7B70',
  },
  savedAddrText: {
    fontSize: 11.5,
    color: PAWFECT_THEME.colors.textCocoa,
    marginTop: 2,
  },
  cartItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3EAE0',
    gap: 10,
  },
  cartItemName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  cartItemPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  summaryBlock: {
    gap: 6,
    paddingTop: 4,
  },
  sumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sumKey: {
    fontSize: 12.5,
    color: PAWFECT_THEME.colors.textLatte,
  },
  sumVal: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  sumTotalKey: {
    fontSize: 15,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  sumTotalVal: {
    fontSize: 18,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  sheetActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  clearBtn: {
    paddingHorizontal: 16,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3EBE2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textLatte,
  },
  confirmOrderBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmOrderText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
});
