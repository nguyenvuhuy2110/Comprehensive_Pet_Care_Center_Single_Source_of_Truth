import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import {
  calculateOrderPricingPreview,
  evaluateProductSafetyForPet,
  OrderFulfillmentType,
  PAWFECT_THEME,
  PetSafetyMatchStatus,
  ProductCategoryType,
} from '@pawfect/shared';
import {
  AnimatedCoinCounter,
  AnimatedSegmentedTabs,
  QIAOMU_TOKENS,
  StaggerReveal,
  TactilePressable,
} from '@/components/pawfect/AnimateUiPrimitives';
import { BoneAndPawConfetti } from '@/components/pawfect/BoneAndPawConfetti';
import { PetIconName, PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { PetBubbleSwitcher } from '@/components/pawfect/PetBubbleSwitcher';
import { usePawfectMobile } from '@/context/PawfectAppContext';

type ShopFilterTab = 'ALL' | 'KIBBLE' | 'TREATS' | 'CARE';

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

  const [categoryTab, setCategoryTab] = useState<ShopFilterTab>('ALL');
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
      .filter((p) => {
        if (categoryTab === 'KIBBLE') {
          return (
            p.categoryType === ProductCategoryType.DRY_FOOD ||
            p.categoryType === ProductCategoryType.VET_PRESCRIPTION_DIET
          );
        }
        if (categoryTab === 'TREATS') {
          return (
            p.categoryType === ProductCategoryType.TREATS_SNACKS ||
            p.categoryType === ProductCategoryType.WET_FOOD_PATE
          );
        }
        if (categoryTab === 'CARE') {
          return (
            p.categoryType === ProductCategoryType.CAT_LITTER ||
            p.categoryType === ProductCategoryType.TOYS ||
            p.categoryType === ProductCategoryType.ACCESSORIES ||
            p.categoryType === ProductCategoryType.SHAMPOO_CARE
          );
        }
        return true;
      })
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
  }, [shopProducts, selectedPet, petAllergens, vetSkus, searchQuery, categoryTab]);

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
    use3dKibbleStudio: boolean;
    icon: PetIconName;
    bg: string;
    accent: string;
  } {
    switch (catType) {
      case ProductCategoryType.DRY_FOOD:
      case ProductCategoryType.VET_PRESCRIPTION_DIET:
        return { use3dKibbleStudio: true, icon: 'pet-bowl', bg: '#FAF2E8', accent: '#E0A224' };
      case ProductCategoryType.CAT_LITTER:
        return { use3dKibbleStudio: false, icon: 'bath-tub', bg: '#E6F8F5', accent: '#38B8A9' };
      case ProductCategoryType.TREATS_SNACKS:
      case ProductCategoryType.WET_FOOD_PATE:
        return { use3dKibbleStudio: false, icon: 'treat-salmon', bg: '#FFECE7', accent: '#FF7E6B' };
      default:
        return { use3dKibbleStudio: false, icon: 'toy-yarn', bg: '#F4EEFF', accent: '#9163F2' };
    }
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <BoneAndPawConfetti triggerKey={confettiKey} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Qiaomu Editorial Header + Cart Counter Pill */}
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>DINH DƯỠNG CÁ NHÂN HÓA</Text>
            <Text style={styles.pageTitle}>Kệ hàng của {selectedPet.name}</Text>
          </View>

          <TactilePressable
            scaleTo={0.93}
            haptic="selection"
            onPress={() => setShowCartSheet(true)}
            style={styles.cartHeaderBtn}
          >
            <PetVectorIcon name="pet-bowl" size={18} />
            <Text style={styles.cartHeaderText}>Giỏ ({totalCartItems})</Text>
          </TactilePressable>
        </View>

        <PetBubbleSwitcher pets={pets} selectedPetId={selectedPet.id} onSelect={selectPet} />

        {/* Smart Pantry Hero Card với hình 3D Studio Kibble Bowl */}
        <StaggerReveal index={0}>
          <View style={styles.pantryStudioBanner}>
            <Image
              source={require('../../../assets/shop-kibble-3d.png')}
              style={styles.pantry3dArt}
              contentFit="cover"
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.pantryEyebrow}>TỦ HẠT THÔNG MINH</Text>
              <Text style={styles.pantryTitle}>
                Còn {activeSmartPantryBowl.daysLeft} ngày ({activeSmartPantryBowl.fillPercent}%)
              </Text>
              <Text style={styles.pantrySub} numberOfLines={1}>
                {activeSmartPantryBowl.productName}
              </Text>
            </View>
            <TactilePressable
              scaleTo={0.93}
              haptic="medium"
              onPress={() => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                oneTapRefillSmartPantry();
                setToast(`Đã đổ đầy tủ hạt & thêm bao mới vào giỏ của ${selectedPet.name}!`);
              }}
              style={styles.refillBtn}
            >
              <Text style={styles.refillBtnText}>Đặt lại</Text>
            </TactilePressable>
          </View>
        </StaggerReveal>

        {/* Thanh lọc danh mục trượt mượt chuẩn Animate UI */}
        <AnimatedSegmentedTabs
          options={[
            { key: 'ALL', label: 'Tất cả' },
            { key: 'KIBBLE', label: 'Hạt 3D' },
            { key: 'TREATS', label: 'Súp & Bánh' },
            { key: 'CARE', label: 'Cát & Đồ' },
          ]}
          value={categoryTab}
          onChange={setCategoryTab}
        />

        {/* Thanh tìm kiếm gọn thoáng */}
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={`Tìm hạt, súp cá hồi, cát hữu cơ cho ${selectedPet.name}...`}
          placeholderTextColor="#B29B8A"
          style={styles.searchBar}
        />

        {toast && (
          <View style={styles.toastPill}>
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        )}

        {/* LƯỚI KỆ HÀNG 2 CỘT CHUẨN QIAOMU E-COMMERCE */}
        <View style={styles.twoColGrid}>
          {evaluatedProducts.map((prod, idx) => {
            const isDanger = prod.safety.status === PetSafetyMatchStatus.ALLERGY_WARNING;
            const isVet = prod.safety.status === PetSafetyMatchStatus.VET_RECOMMENDED;
            const visual = resolveProductVisual(prod.categoryType);

            return (
              <StaggerReveal
                key={prod.id}
                index={Math.min(idx, 5)}
                style={styles.productTileWrap}
              >
                <View
                  style={[
                    styles.productTile,
                    isDanger ? styles.tileDanger : isVet ? styles.tileVet : null,
                  ]}
                >
                  <View style={[styles.productArtBox, { backgroundColor: visual.bg }]}>
                    {visual.use3dKibbleStudio ? (
                      <Image
                        source={require('../../../assets/shop-kibble-3d.png')}
                        style={styles.productStudioImg}
                        contentFit="cover"
                      />
                    ) : (
                      <PetVectorIcon
                        name={visual.icon}
                        size={42}
                        color={QIAOMU_TOKENS.palette.inkPrimary}
                        secondaryColor={visual.accent}
                      />
                    )}
                    <View
                      style={[
                        styles.safetyTagFloating,
                        isDanger
                          ? { backgroundColor: '#FFE5E8' }
                          : isVet
                            ? { backgroundColor: '#DDF6F1' }
                            : { backgroundColor: 'rgba(255,255,255,0.92)' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.safetyTagText,
                          isDanger
                            ? { color: '#D93B4E' }
                            : isVet
                              ? { color: '#1E7B70' }
                              : { color: QIAOMU_TOKENS.palette.inkPrimary },
                        ]}
                      >
                        {isDanger ? 'Chặn dị ứng!' : isVet ? 'BS Khuyên' : 'An toàn'}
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
                    <TactilePressable
                      disabled={isDanger}
                      scaleTo={0.85}
                      haptic="light"
                      onPress={() => addToShopCart(prod)}
                    >
                      <View style={[styles.plusBtn, isDanger ? styles.plusBtnDisabled : null]}>
                        <Text style={styles.plusBtnText}>{isDanger ? '×' : '+'}</Text>
                      </View>
                    </TactilePressable>
                  </View>
                </View>
              </StaggerReveal>
            );
          })}
        </View>
      </ScrollView>

      {/* THANH NỔI GIỎ HÀNG ROLLING NUMBER */}
      {totalCartItems > 0 && !showCartSheet && (
        <TactilePressable
          scaleTo={0.97}
          haptic="selection"
          onPress={() => setShowCartSheet(true)}
          style={styles.floatingCheckoutBar}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.floatingCheckoutLeft}>{totalCartItems} món • </Text>
            <AnimatedCoinCounter
              value={pricing.totalVnd}
              suffix="đ"
              textStyle={styles.floatingCheckoutLeft}
            />
          </View>
          <Text style={styles.floatingCheckoutRight}>Thanh toán →</Text>
        </TactilePressable>
      )}

      {/* BOTTOM SHEET GIỎ HÀNG */}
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
                  <TactilePressable
                    haptic="medium"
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
                  </TactilePressable>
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
    backgroundColor: QIAOMU_TOKENS.palette.canvasWarm,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 144,
    gap: 13,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  eyebrow: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.0,
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  pageTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 23,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    letterSpacing: -0.4,
  },
  cartHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF4D4',
    paddingHorizontal: 13,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#FCE3A4',
  },
  cartHeaderText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 12.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  pantryStudioBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFF6E6',
    borderRadius: 24,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F6E3C4',
  },
  pantry3dArt: {
    width: 58,
    height: 58,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  pantryEyebrow: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#B5780A',
  },
  pantryTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  pantrySub: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11.5,
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  refillBtn: {
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 16,
  },
  refillBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '900',
  },
  searchBar: {
    height: 45,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE4D8',
    paddingHorizontal: 15,
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 13.5,
    fontWeight: '600',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  toastPill: {
    backgroundColor: '#E5F8F5',
    borderRadius: 16,
    padding: 11,
  },
  toastText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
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
  productTileWrap: {
    width: '48.2%',
  },
  productTile: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 11,
    borderWidth: 1.5,
    borderColor: '#EFE4D8',
    justifyContent: 'space-between',
  },
  tileVet: {
    borderColor: '#9CE3D8',
  },
  tileDanger: {
    borderColor: '#FFC2C9',
    backgroundColor: '#FFF8F9',
  },
  productArtBox: {
    height: 112,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 8,
    overflow: 'hidden',
  },
  productStudioImg: {
    width: 170,
    height: 112,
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
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 9.5,
    fontWeight: '900',
  },
  brandLabel: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10,
    fontWeight: '800',
    color: '#A68F7E',
    textTransform: 'uppercase',
  },
  productName: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    lineHeight: 17,
    marginTop: 2,
  },
  feedDaysHint: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11,
    fontWeight: '800',
    color: '#238C80',
    marginTop: 4,
  },
  dangerReason: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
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
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 14,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  plusBtn: {
    width: 33,
    height: 33,
    borderRadius: 17,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusBtnDisabled: {
    backgroundColor: '#E5D8CE',
  },
  plusBtnText: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '900',
    marginTop: -1,
  },
  floatingCheckoutBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 98,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#2E2118',
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#2E2118',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  floatingCheckoutLeft: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
  },
  floatingCheckoutRight: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFD470',
    fontSize: 13.5,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(46, 33, 24, 0.40)',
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
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 18,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  closeText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 13.5,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  emptyCartText: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 13,
    color: QIAOMU_TOKENS.palette.inkSecondary,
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
    borderColor: QIAOMU_TOKENS.palette.coralPrimary,
  },
  fulfillTabTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 12,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  fulfillTabSub: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 10.5,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: 2,
  },
  savedAddressBox: {
    backgroundColor: '#F3FAF8',
    borderRadius: 16,
    padding: 12,
  },
  savedAddrLabel: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12,
    fontWeight: '800',
    color: '#1E7B70',
  },
  savedAddrText: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11.5,
    color: QIAOMU_TOKENS.palette.inkPrimary,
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
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 13,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  cartItemPrice: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 13,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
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
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12.5,
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  sumVal: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12.5,
    fontWeight: '800',
  },
  sumTotalKey: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 15,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  sumTotalVal: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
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
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 13,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  confirmOrderBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmOrderText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '900',
  },
});
