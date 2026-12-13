import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { PAWFECT_THEME, PetSpecies } from '@pawfect/shared';
import {
  AnimatedSegmentedTabs,
  QIAOMU_TOKENS,
  QiaomuSubScreenHeader,
  StaggerReveal,
  TactilePressable,
} from '@/components/pawfect/AnimateUiPrimitives';
import { BirthdayGiftBoxWidget } from '@/components/pawfect/BirthdayGiftBoxWidget';
import { BoneAndPawConfetti } from '@/components/pawfect/BoneAndPawConfetti';
import { FlyingCoinWalletCard } from '@/components/pawfect/FlyingCoinWalletCard';
import { PawStampCardWidget } from '@/components/pawfect/PawStampCardWidget';
import { PetBubbleSwitcher } from '@/components/pawfect/PetBubbleSwitcher';
import { PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { usePawfectMobile } from '@/context/PawfectAppContext';

const REWARD_VOUCHERS = [
  { code: 'PAW50K', title: 'Giảm 50.000đ đơn Đồ ăn & Cát từ 300k', coinCost: 80 },
  { code: 'OZONEFREE', title: 'Miễn phí nâng cấp Sục Bồn Sữa Ozone (120k)', coinCost: 120 },
  { code: 'CIAOTREAT', title: 'Đổi 1 Gói Súp Thưởng Cá Hồi 4 Thanh Miễn Phí', coinCost: 60 },
];

type LoyaltySubTab = 'stamp_wallet' | 'badges_bday' | 'memories_wrapped';

export default function LoyaltyCombosAndMemoriesTab() {
  const router = useRouter();
  const {
    user,
    pets,
    selectedPet,
    selectPet,
    familyComboPass,
    lastSlammedStampIdx,
    slamNextComboStamp,
    avatarBadgesCatalog,
    unlockOrEquipAvatarBadge,
    activeBirthdayBox,
    unboxBirthdayGift,
    redeemCoinVoucher,
    growthTimeline,
    annualWrapped,
  } = usePawfectMobile();

  const [subTab, setSubTab] = useState<LoyaltySubTab>('stamp_wallet');
  const [coinFlyTrigger, setCoinFlyTrigger] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <BoneAndPawConfetti triggerKey={confettiKey} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <QiaomuSubScreenHeader
          eyebrow="SỔ TẮM GIA ĐÌNH & PAW COINS"
          title="Đặc Quyền & Kỷ Niệm"
          onBack={() => router.push('/(tabs)')}
        />

        <FlyingCoinWalletCard
          memberName={user?.fullName || 'Gia đình Mochi & Bơ'}
          pawCoins={user?.pawCoins ?? 340}
          coinBurstTrigger={coinFlyTrigger}
        />

        <PetBubbleSwitcher pets={pets} selectedPetId={selectedPet.id} onSelect={selectPet} />

        {/* Animate UI Sliding Pill Tabs */}
        <AnimatedSegmentedTabs
          options={[
            { key: 'stamp_wallet', label: 'Sổ Tắm & Xu' },
            { key: 'badges_bday', label: 'Khung & Quà' },
            { key: 'memories_wrapped', label: 'Kỷ Niệm Năm' },
          ]}
          value={subTab}
          onChange={setSubTab}
        />

        {toast && (
          <View style={styles.toastBox}>
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        )}

        {/* PHÂN MỤC 1: SỔ TẮM ĐÓNG DẤU CHÂN & ĐỔI VOUCHER BẰNG XU */}
        {subTab === 'stamp_wallet' && (
          <StaggerReveal index={0} style={{ gap: 14 }}>
            <PawStampCardWidget
              pass={familyComboPass}
              lastSlammedIndex={lastSlammedStampIdx}
              onSimulateCheckInStamp={() => {
                const msg = slamNextComboStamp();
                setCoinFlyTrigger((c) => c + 1);
                setToast(msg);
              }}
            />

            <View style={styles.cleanCard}>
              <View style={styles.cardHeaderInline}>
                <PetVectorIcon name="bone-coin" size={20} />
                <Text style={styles.sectionTitle}>Đổi Paw Coins Lấy Quà &amp; Ưu Đãi</Text>
              </View>
              {REWARD_VOUCHERS.map((v) => (
                <View key={v.code} style={styles.voucherRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.voucherCode}>{v.code}</Text>
                    <Text style={styles.voucherDesc}>{v.title}</Text>
                  </View>
                  <TactilePressable
                    scaleTo={0.93}
                    haptic="medium"
                    onPress={() => {
                      const msg = redeemCoinVoucher(v.code, v.coinCost);
                      setConfettiKey((k) => k + 1);
                      setToast(msg);
                    }}
                  >
                    <View style={styles.redeemBtn}>
                      <PetVectorIcon name="bone-coin" size={14} />
                      <Text style={styles.redeemBtnText}>{v.coinCost} Xu</Text>
                    </View>
                  </TactilePressable>
                </View>
              ))}
            </View>
          </StaggerReveal>
        )}

        {/* PHÂN MỤC 2: TỦ PHỤ KIỆN KHUNG AVATAR & HỘP QUÀ SINH NHẬT */}
        {subTab === 'badges_bday' && (
          <StaggerReveal index={0} style={{ gap: 14 }}>
            <BirthdayGiftBoxWidget
              offer={activeBirthdayBox}
              onUnbox={() => {
                unboxBirthdayGift();
                setConfettiKey((k) => k + 1);
                setToast(`Đã mở hộp quà sinh nhật đặc biệt của bé ${selectedPet.name}!`);
              }}
            />

            <View style={styles.cleanCard}>
              <View style={styles.cardHeaderInline}>
                <PetVectorIcon name="royal-crown" size={20} />
                <Text style={styles.sectionTitle}>
                  Tủ Huy Hiệu Căn Cước 3D Của {selectedPet.name}
                </Text>
              </View>
              <Text style={styles.helperText}>
                Đeo huy hiệu nào là Thẻ Căn Cước Pet ID 3D Hologram của bé sẽ sáng lấp lánh ngay!
              </Text>

              {avatarBadgesCatalog.map((b) => (
                <View key={b.code} style={styles.badgeRow}>
                  <View style={styles.badgeIconCircle}>
                    <PetVectorIcon name="royal-crown" size={22} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.badgeName}>{b.name}</Text>
                    <Text style={styles.voucherDesc}>{b.unlockCondition}</Text>
                  </View>
                  <TactilePressable
                    scaleTo={0.93}
                    haptic="selection"
                    onPress={() => {
                      const msg = unlockOrEquipAvatarBadge(b.code);
                      setToast(msg);
                    }}
                  >
                    <View
                      style={[
                        styles.equipBtn,
                        b.isEquipped ? styles.equipBtnActive : null,
                      ]}
                    >
                      <Text style={styles.equipBtnText}>
                        {b.isEquipped
                          ? 'Đang đeo'
                          : b.isUnlocked
                            ? 'Đeo ngay'
                            : `Mở (${b.coinCost} Xu)`}
                      </Text>
                    </View>
                  </TactilePressable>
                </View>
              ))}

              <TactilePressable
                haptic="medium"
                onPress={() => router.push('/(tabs)/pets')}
                style={styles.mintCtaBtn}
              >
                <PetVectorIcon name="pet-id-collar" size={18} color="#FFFFFF" secondaryColor="#BFF5EC" />
                <Text style={styles.mintCtaText}>
                  Xem Thẻ Căn Cước 3D Mới Của {selectedPet.name}
                </Text>
              </TactilePressable>
            </View>
          </StaggerReveal>
        )}

        {/* PHÂN MỤC 3: ALBUM HÀNH TRÌNH LỚN KHÔN & THIỆP TỔNG KẾT "1 NĂM CỦA BOSS" */}
        {subTab === 'memories_wrapped' && (
          <StaggerReveal index={0} style={{ gap: 14 }}>
            <View style={styles.wrappedCard}>
              <Text style={styles.wrappedTag}>PAWFECT WRAPPED {annualWrapped.year}</Text>
              <Image
                source={
                  annualWrapped.species === PetSpecies.CAT
                    ? require('../../../assets/bo-pixar-happy.png')
                    : require('../../../assets/mochi-pixar-happy.png')
                }
                style={styles.wrappedPixarAvatar}
                contentFit="cover"
              />
              <Text style={styles.wrappedTitle}>1 Năm Đáng Nhớ Của {annualWrapped.petName}</Text>
              <Text style={styles.wrappedAward}>{annualWrapped.bossTitleAwardVi}</Text>

              <View style={styles.statsGrid}>
                <View style={styles.statTile}>
                  <Text style={styles.statBig}>{annualWrapped.totalSpaVisits} lần</Text>
                  <Text style={styles.statSmall}>Đi tắm thơm phức</Text>
                </View>
                <View style={styles.statTile}>
                  <Text style={styles.statBig}>+{annualWrapped.weightDeltaKg} kg</Text>
                  <Text style={styles.statSmall}>
                    Từ {annualWrapped.startWeightKg}kg → {annualWrapped.currentWeightKg}kg
                  </Text>
                </View>
                <View style={styles.statTile}>
                  <Text style={styles.statBig}>{annualWrapped.vaccinesCompleted} mũi</Text>
                  <Text style={styles.statSmall}>Tiêm chủng dũng cảm</Text>
                </View>
                <View style={styles.statTile}>
                  <Text style={styles.statBig}>{annualWrapped.totalKibbleKgChomped} kg</Text>
                  <Text style={styles.statSmall}>Hạt ngon đã chén</Text>
                </View>
              </View>

              <TactilePressable
                haptic="medium"
                onPress={() => {
                  setConfettiKey((k) => k + 1);
                  setCoinFlyTrigger((c) => c + 1);
                  setToast(`Đã tạo thiệp "1 Năm Của ${annualWrapped.petName}" sẵn sàng khoe Story!`);
                }}
                style={styles.shareWrappedBtn}
              >
                <Text style={styles.shareWrappedText}>Chia sẻ Thiệp Kỷ Niệm Lên Story</Text>
              </TactilePressable>
            </View>

            <View style={styles.cleanCard}>
              <Text style={styles.sectionTitle}>
                Hành Trình Lớn Khôn Của {selectedPet.name}
              </Text>
              {growthTimeline.map((m) => (
                <View key={m.id} style={styles.timelineRow}>
                  <View style={styles.timelineDot}>
                    <PetVectorIcon name="star-medal" size={18} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.timelineDate}>
                      {new Date(m.dateIso).toLocaleDateString('vi-VN')}
                    </Text>
                    <Text style={styles.badgeName}>{m.titleVi}</Text>
                    <Text style={styles.voucherDesc}>{m.subtitleVi}</Text>
                  </View>
                </View>
              ))}
            </View>
          </StaggerReveal>
        )}
      </ScrollView>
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
    paddingBottom: 118,
    gap: 14,
  },
  toastBox: {
    backgroundColor: '#E5F8F5',
    borderRadius: 16,
    padding: 12,
  },
  toastText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#1E7B70',
    lineHeight: 18,
  },
  cleanCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EFE4D8',
    shadowColor: '#B88967',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 2,
  },
  cardHeaderInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  sectionTitle: {
    flex: 1,
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 15.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  helperText: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginBottom: 8,
  },
  voucherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFBF7',
    borderRadius: 18,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  voucherCode: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  voucherDesc: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    lineHeight: 17,
  },
  redeemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF4D4',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#FCE3A4',
  },
  redeemBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 11.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#FFFBF7',
    borderRadius: 18,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  badgeIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: '#FFF6DE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeName: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  equipBtn: {
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  equipBtnActive: {
    backgroundColor: QIAOMU_TOKENS.palette.mintAccent,
  },
  equipBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '900',
  },
  mintCtaBtn: {
    marginTop: 12,
    height: 46,
    borderRadius: 23,
    backgroundColor: QIAOMU_TOKENS.palette.mintAccent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  mintCtaText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
  },
  wrappedCard: {
    backgroundColor: '#F5EFFF',
    borderRadius: 30,
    padding: 20,
    borderWidth: 1.5,
    borderColor: '#DECFFC',
    alignItems: 'center',
    gap: 8,
  },
  wrappedTag: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10.5,
    letterSpacing: 1.1,
    fontWeight: '800',
    color: '#6D28D9',
  },
  wrappedPixarAvatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  wrappedTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 19,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    textAlign: 'center',
  },
  wrappedAward: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 8,
    justifyContent: 'space-between',
    width: '100%',
  },
  statTile: {
    width: '48.2%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    alignItems: 'center',
  },
  statBig: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 17,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  statSmall: {
    marginTop: 2,
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 11,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkSecondary,
    textAlign: 'center',
  },
  shareWrappedBtn: {
    width: '100%',
    height: 46,
    borderRadius: 23,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareWrappedText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    marginTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F2E7DC',
  },
  timelineDot: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: '#FFF3EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineDate: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
});
