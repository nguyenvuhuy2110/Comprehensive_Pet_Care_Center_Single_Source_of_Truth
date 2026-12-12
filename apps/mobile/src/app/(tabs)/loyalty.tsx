import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PAWFECT_THEME, PetSpecies } from '@pawfect/shared';
import { BirthdayGiftBoxWidget } from '@/components/pawfect/BirthdayGiftBoxWidget';
import { BoneAndPawConfetti } from '@/components/pawfect/BoneAndPawConfetti';
import { ChubbyCard } from '@/components/pawfect/ChubbyCard';
import { FlyingCoinWalletCard } from '@/components/pawfect/FlyingCoinWalletCard';
import { JellyPawButton } from '@/components/pawfect/JellyPawButton';
import { PawStampCardWidget } from '@/components/pawfect/PawStampCardWidget';
import { PetBubbleSwitcher } from '@/components/pawfect/PetBubbleSwitcher';
import { usePawfectMobile } from '@/context/PawfectAppContext';

const REWARD_VOUCHERS = [
  { code: 'PAW50K', title: 'Giảm 50.000đ đơn Đồ ăn & Cát từ 300k', coinCost: 80 },
  { code: 'OZONEFREE', title: 'Miễn phí nâng cấp Sục Bồn Sữa Ozone (120k)', coinCost: 120 },
  { code: 'CIAOTREAT', title: 'Đổi 1 Gói Súp Thưởng CIAO 4 Thanh Miễn Phí', coinCost: 60 },
];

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

  const [subTab, setSubTab] = useState<'stamp_wallet' | 'badges_bday' | 'memories_wrapped'>(
    'stamp_wallet',
  );
  const [coinFlyTrigger, setCoinFlyTrigger] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  return (
    <SafeAreaView style={styles.safeArea}>
      <BoneAndPawConfetti triggerKey={confettiKey} />

      <ScrollView contentContainerStyle={styles.content}>
        <FlyingCoinWalletCard
          memberName={user?.fullName || 'Gia đình Mochi & Bơ'}
          pawCoins={user?.pawCoins ?? 340}
          coinBurstTrigger={coinFlyTrigger}
        />

        <PetBubbleSwitcher pets={pets} selectedPetId={selectedPet.id} onSelect={selectPet} />

        {/* Thanh 3 Phân Mục Thành Viên & Kỷ Niệm */}
        <View style={styles.subTabsRow}>
          {[
            { key: 'stamp_wallet' as const, label: '🎟️ Sổ Tắm & Xu' },
            { key: 'badges_bday' as const, label: '👑 Avatar & Quà SN' },
            { key: 'memories_wrapped' as const, label: '📖 1 Năm Của Boss' },
          ].map((t) => {
            const active = subTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setSubTab(t.key)}
                style={[styles.subPill, active ? styles.subPillActive : undefined]}
              >
                <Text style={[styles.subPillText, active ? styles.subPillTextActive : undefined]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {toast && (
          <View style={styles.toastBox}>
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        )}

        {/* PHÂN MỤC 1: SỔ TẮM ĐÓNG DẤU CHÂN "CỘP!" & ĐỔI VOUCHER BẰNG XU */}
        {subTab === 'stamp_wallet' && (
          <>
            <PawStampCardWidget
              pass={familyComboPass}
              lastSlammedIndex={lastSlammedStampIdx}
              onSimulateCheckInStamp={() => {
                const msg = slamNextComboStamp();
                setCoinFlyTrigger((c) => c + 1);
                setToast(msg);
              }}
            />

            <ChubbyCard>
              <Text style={styles.sectionTitle}>🎁 Đổi Xu Xương Thưởng Lấy Quà & Voucher</Text>
              {REWARD_VOUCHERS.map((v) => (
                <View key={v.code} style={styles.voucherRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.voucherCode}>{v.code}</Text>
                    <Text style={styles.voucherDesc}>{v.title}</Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      const msg = redeemCoinVoucher(v.code, v.coinCost);
                      setConfettiKey((k) => k + 1);
                      setToast(msg);
                    }}
                    style={styles.redeemBtn}
                  >
                    <Text style={styles.redeemBtnText}>🦴 {v.coinCost} Xu</Text>
                  </Pressable>
                </View>
              ))}
            </ChubbyCard>
          </>
        )}

        {/* PHÂN MỤC 2: TỦ PHỤ KIỆN KHUNG AVATAR DŨNG SĨ & HỘP QUÀ SINH NHẬT RUNG LẮC */}
        {subTab === 'badges_bday' && (
          <>
            <BirthdayGiftBoxWidget
              offer={activeBirthdayBox}
              onUnbox={() => {
                unboxBirthdayGift();
                setConfettiKey((k) => k + 1);
                setToast(`🎂 Bất ngờ chưa! Đã mở hộp quà sinh nhật riêng của bé ${selectedPet.name}!`);
              }}
            />

            <ChubbyCard>
              <Text style={styles.sectionTitle}>
                👑 Tủ Phụ Kiện & Huy Hiệu Khung Avatar Của {selectedPet.name}
              </Text>
              <Text style={styles.helperText}>
                Đeo phụ kiện nào là Thẻ Căn Cước Pet ID 3D của bé sẽ lấp lánh huy hiệu đó ngay!
              </Text>

              {avatarBadgesCatalog.map((b) => (
                <View key={b.code} style={styles.badgeRow}>
                  <Text style={{ fontSize: 28 }}>{b.iconEmoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.badgeName}>{b.name}</Text>
                    <Text style={styles.voucherDesc}>{b.unlockCondition}</Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      const msg = unlockOrEquipAvatarBadge(b.code);
                      setToast(msg);
                    }}
                    style={[
                      styles.equipBtn,
                      b.isEquipped ? styles.equipBtnActive : undefined,
                    ]}
                  >
                    <Text style={styles.equipBtnText}>
                      {b.isEquipped
                        ? '✅ Đang đeo'
                        : b.isUnlocked
                          ? 'Đeo ngay'
                          : `Mở (${b.coinCost} Xu)`}
                    </Text>
                  </Pressable>
                </View>
              ))}

              <JellyPawButton
                variant="mint"
                emoji="🪪"
                label={`Xem Thẻ Căn Cước 3D Mới Của ${selectedPet.name}`}
                onPress={() => router.push('/(tabs)/pets')}
                style={{ marginTop: 12 }}
              />
            </ChubbyCard>
          </>
        )}

        {/* PHÂN MỤC 3: ALBUM HÀNH TRÌNH LỚN KHÔN & THIỆP TỔNG KẾT "1 NĂM CỦA BOSS" */}
        {subTab === 'memories_wrapped' && (
          <>
            {/* Thiệp Tổng Kết Cuối Năm "1 Năm Của Boss" (Spotify Wrapped Style) */}
            <View style={styles.wrappedCard}>
              <Text style={styles.wrappedTag}>✨ PAWFECT WRAPPED {annualWrapped.year} ✨</Text>
              <Text style={styles.wrappedHeroEmoji}>
                {annualWrapped.species === PetSpecies.CAT ? '🐱👑' : '🐶🏆'}
              </Text>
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
                  <Text style={styles.statSmall}>Tiêm dũng cảm</Text>
                </View>
                <View style={styles.statTile}>
                  <Text style={styles.statBig}>{annualWrapped.totalKibbleKgChomped} kg</Text>
                  <Text style={styles.statSmall}>Hạt ngon đã chén</Text>
                </View>
              </View>

              <JellyPawButton
                emoji="📲"
                label="Khoe Thiệp '1 Năm Của Boss' Lên Story"
                onPress={() => {
                  setConfettiKey((k) => k + 1);
                  setCoinFlyTrigger((c) => c + 1);
                  setToast(`💖 Đã tạo ảnh thiệp "1 Năm Của ${annualWrapped.petName}" sẵn sàng khoe bạn bè!`);
                }}
              />
            </View>

            {/* Dòng thời gian Hành trình lớn khôn */}
            <ChubbyCard>
              <Text style={styles.sectionTitle}>
                📖 Album Hành Trình Lớn Khôn Của {selectedPet.name}
              </Text>
              {growthTimeline.map((m) => (
                <View key={m.id} style={styles.timelineRow}>
                  <View style={styles.timelineDot}>
                    <Text style={{ fontSize: 17 }}>{m.emoji}</Text>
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
            </ChubbyCard>
          </>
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
  subTabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  subPill: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 9,
    borderRadius: PAWFECT_THEME.radii.pill,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    alignItems: 'center',
  },
  subPillActive: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  subPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  subPillTextActive: {
    color: '#FFFFFF',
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
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    marginBottom: 4,
  },
  helperText: {
    fontSize: 12,
    color: PAWFECT_THEME.colors.textLatte,
    marginBottom: 8,
  },
  voucherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: 16,
    padding: 12,
    marginTop: 8,
  },
  voucherCode: {
    fontSize: 13,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  voucherDesc: {
    fontSize: 12,
    color: PAWFECT_THEME.colors.textLatte,
    lineHeight: 17,
  },
  redeemBtn: {
    backgroundColor: PAWFECT_THEME.colors.accentButterBiscuit,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: PAWFECT_THEME.radii.pill,
  },
  redeemBtnText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: 16,
    padding: 12,
    marginTop: 8,
  },
  badgeName: {
    fontSize: 13,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  equipBtn: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  equipBtnActive: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintBubble,
  },
  equipBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  wrappedCard: {
    backgroundColor: PAWFECT_THEME.colors.accentLavenderSoft,
    borderRadius: PAWFECT_THEME.radii.heroCard,
    padding: 18,
    borderWidth: 2,
    borderColor: PAWFECT_THEME.colors.accentLavenderCollar,
    alignItems: 'center',
    gap: 8,
  },
  wrappedTag: {
    fontSize: 11,
    fontWeight: '900',
    color: '#6D28D9',
  },
  wrappedHeroEmoji: {
    fontSize: 44,
  },
  wrappedTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    textAlign: 'center',
  },
  wrappedAward: {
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
  },
  statTile: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
  },
  statBig: {
    fontSize: 17,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  statSmall: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textLatte,
    textAlign: 'center',
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  timelineDot: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineDate: {
    fontSize: 10.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
});
