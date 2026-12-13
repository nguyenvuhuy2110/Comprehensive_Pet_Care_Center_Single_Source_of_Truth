import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { PAWFECT_THEME, SPA_STAGE_TIMELINE } from '@pawfect/shared';
import {
  AnimatedCoinCounter,
  QIAOMU_TOKENS,
  QiaomuSectionTitle,
  StaggerReveal,
  TactilePressable,
} from '@/components/pawfect/AnimateUiPrimitives';
import { FullBleedPetSanctuary } from '@/components/pawfect/FullBleedPetSanctuary';
import { PawfectLogoMark, PetIconName, PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { PetBubbleSwitcher } from '@/components/pawfect/PetBubbleSwitcher';
import { usePawfectMobile } from '@/context/PawfectAppContext';

/**
 * TRANG CHỦ PAWFECT CARE v2.0 (QIAOMU UI EDITORIAL RHYTHM + ANIMATE UI + PIXAR 3D):
 * - Phá vỡ lối xếp chồng thẻ chữ nhật nhàm chán ("Anti-AI-Slop") bằng nhịp điệu bất đối xứng:
 *   1. Editorial Header + Rolling PawCoins Counter + Chuông thông báo kính nổi
 *   2. Sân khấu Thú cưng 3D Pixar sống động tràn nắng (Hero Focal Point)
 *   3. Thẻ Dynamic Island Live Spa (đậm nét tương phản ấm áp)
 *   4. Bento Grid bất đối xứng 2 cột cho Sổ Tủ Hạt & Thẻ Căn Cước Hologram 3D
 */
export default function CustomerHomeTab() {
  const router = useRouter();
  const {
    user,
    pets,
    selectedPet,
    selectPet,
    activeSpaAppointment,
    hasActiveSpaForSelectedPet,
    activeSmartPantryBowl,
    activeMedicalRecord,
    familyComboPass,
    unreadNotificationCount,
  } = usePawfectMobile();

  const currentStageIdx = Math.max(
    0,
    SPA_STAGE_TIMELINE.findIndex((s) => s.stage === activeSpaAppointment.currentSpaStage),
  );
  const currentStage = SPA_STAGE_TIMELINE[currentStageIdx] || SPA_STAGE_TIMELINE[1];

  const pendingDoses =
    activeMedicalRecord.petId === selectedPet.id
      ? activeMedicalRecord.todayDoseSchedule.filter((d) => !d.isCompleted).length
      : 0;

  function go(path: string) {
    router.push(path as '/(tabs)/booking');
  }

  const quickDock: {
    label: string;
    sub: string;
    icon: PetIconName;
    bg: string;
    accent: string;
    href: string;
  }[] = [
    {
      label: 'Đặt Spa',
      sub: '-15% Giờ vàng',
      icon: 'spa-scissors',
      bg: '#FFEBE5',
      accent: '#FF7E6B',
      href: '/(tabs)/booking',
    },
    {
      label: 'Thú Y SOS',
      sub: 'Khám 30s',
      icon: 'vet-stethoscope',
      bg: '#E4F8F4',
      accent: '#38B8A9',
      href: '/(tabs)/vet-care',
    },
    {
      label: 'Cửa hàng',
      sub: 'Lọc dị ứng',
      icon: 'pet-bowl',
      bg: '#FFF5DA',
      accent: '#E6A822',
      href: '/(tabs)/shop',
    },
    {
      label: 'Quà & Xu',
      sub: `${familyComboPass.remainingSessions} dấu tắm`,
      icon: 'royal-crown',
      bg: '#F2EBFF',
      accent: '#9163F2',
      href: '/(tabs)/loyalty',
    },
  ];

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. QIAOMU EDITORIAL HEADER + ROLLING COIN COUNTER */}
        <StaggerReveal index={0} style={styles.headerBar}>
          <TactilePressable
            scaleTo={0.96}
            haptic="selection"
            onPress={() => go('/(tabs)/profile')}
            style={styles.greetingLeft}
          >
            <PawfectLogoMark size={40} />
            <View>
              <Text style={styles.eyebrowGreeting}>NGÔI NHÀ THÚ CƯNG</Text>
              <Text style={styles.customerName}>{user?.fullName || 'Khách hàng'}</Text>
            </View>
          </TactilePressable>

          <View style={styles.headerRight}>
            <TactilePressable
              scaleTo={0.94}
              onPress={() => go('/(tabs)/loyalty')}
              style={styles.coinPill}
            >
              <PetVectorIcon name="bone-coin" size={17} />
              <AnimatedCoinCounter
                value={user?.pawCoins ?? 0}
                textStyle={styles.coinValue}
              />
            </TactilePressable>

            <TactilePressable
              scaleTo={0.92}
              onPress={() => go('/(tabs)/notifications')}
              style={styles.bellCircle}
            >
              <PetVectorIcon
                name="bell-chime"
                size={19}
                color={QIAOMU_TOKENS.palette.inkPrimary}
                secondaryColor={QIAOMU_TOKENS.palette.coralPrimary}
              />
              {unreadNotificationCount > 0 && <View style={styles.redDot} />}
            </TactilePressable>
          </View>
        </StaggerReveal>

        {/* 2. DẢI CHÂN DUNG PIXAR 3D CHỌN BÉ NHANH */}
        <StaggerReveal index={1}>
          <PetBubbleSwitcher
            pets={pets}
            selectedPetId={selectedPet.id}
            onSelect={selectPet}
          />
        </StaggerReveal>

        {/* 3. HERO FOCAL POINT: SÂN KHẤU HOẠT HÌNH 3D PIXAR ĐA TƯ THẾ */}
        <StaggerReveal index={2}>
          <FullBleedPetSanctuary
            petName={selectedPet.name}
            species={selectedPet.species}
            breed={selectedPet.breed}
            weightKg={selectedPet.weightKg}
            mode="ROOM"
          />
        </StaggerReveal>

        {/* 4. DẢI 4 LỐI TẮT TACTILE SQUIRCLE (FINCH / iOS 18 STYLE) */}
        <StaggerReveal index={3} style={styles.quickDockRow}>
          {quickDock.map((item) => (
            <TactilePressable
              key={item.label}
              scaleTo={0.92}
              onPress={() => go(item.href)}
              style={styles.quickDockCol}
            >
              <View style={[styles.squircleIcon, { backgroundColor: item.bg }]}>
                <PetVectorIcon
                  name={item.icon}
                  size={25}
                  color={QIAOMU_TOKENS.palette.inkPrimary}
                  secondaryColor={item.accent}
                />
              </View>
              <Text style={styles.quickLabel}>{item.label}</Text>
              <Text style={styles.quickSub} numberOfLines={1}>
                {item.sub}
              </Text>
            </TactilePressable>
          ))}
        </StaggerReveal>

        {/* 5. DYNAMIC ISLAND LIVE ACTIVITY CARD (TƯƠNG PHẢN CAO, HỢP LOGIC THEO BÉ ĐANG CHỌN) */}
        <StaggerReveal index={4}>
          {hasActiveSpaForSelectedPet ? (
            <TactilePressable
              scaleTo={0.98}
              onPress={() => go('/(tabs)/spa-tracker')}
              style={styles.dynamicIslandDark}
            >
              <View style={styles.islandIconBubble}>
                <PetVectorIcon
                  name="bath-tub"
                  size={24}
                  color="#1B7B6E"
                  secondaryColor="#5CE0CE"
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.islandBadgeRow}>
                  <View style={styles.liveGreenDot} />
                  <Text style={styles.islandEyebrow}>
                    LIVE SPA 3D • BƯỚC {currentStage.stepIndex}/5
                  </Text>
                </View>
                <Text style={styles.islandHeadline}>
                  {selectedPet.name}: {currentStage.titleVi}
                </Text>
                <View style={styles.islandProgressTrack}>
                  <View
                    style={[
                      styles.islandProgressFill,
                      { width: `${(currentStage.stepIndex / 5) * 100}%` },
                    ]}
                  />
                </View>
              </View>
              <View style={styles.islandArrowPill}>
                <Text style={styles.islandArrowText}>Xem 3D</Text>
              </View>
            </TactilePressable>
          ) : (
            <TactilePressable
              scaleTo={0.98}
              onPress={() => go('/(tabs)/booking')}
              style={styles.calmAppointmentBanner}
            >
              <View style={[styles.islandIconBubble, { backgroundColor: '#FFEBE5' }]}>
                <PetVectorIcon
                  name="spa-scissors"
                  size={23}
                  color={QIAOMU_TOKENS.palette.inkPrimary}
                  secondaryColor={QIAOMU_TOKENS.palette.coralPrimary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.calmBannerEyebrow}>GỢI Ý CHĂM LÔNG HÔM NAY</Text>
                <Text style={styles.calmBannerTitle}>
                  Đặt Spa thảo dược cho {selectedPet.name}
                </Text>
                <Text style={styles.calmBannerSub}>
                  Khung Happy Hour 09:30 - 13:30 đang giảm ngay 15%
                </Text>
              </View>
              <Text style={styles.chevronCocoa}>›</Text>
            </TactilePressable>
          )}
        </StaggerReveal>

        {/* 6. QIAOMU ASYMMETRIC BENTO GRID: TỦ HẠT THÔNG MINH & THẺ PET ID HOLOGRAM */}
        <StaggerReveal index={5} style={{ gap: 10 }}>
          <QiaomuSectionTitle
            eyebrow="CHĂM SÓC CÁ NHÂN HÓA"
            title={`Góc riêng của ${selectedPet.name}`}
            actionLabel="Mở Pet ID →"
            onAction={() => go('/(tabs)/pets')}
          />

          <View style={styles.bentoTwoCol}>
            {/* Cột trái: Smart Pantry Bowl */}
            <TactilePressable
              scaleTo={0.96}
              onPress={() => go('/(tabs)/shop')}
              style={styles.bentoHalfWrap}
            >
              <View style={[styles.bentoTile, { backgroundColor: '#FFF6E3' }]}>
                <View style={styles.bentoTopRow}>
                  <PetVectorIcon name="pet-bowl" size={24} color="#8C5D0A" secondaryColor="#F5B324" />
                  <View style={styles.bentoMiniPill}>
                    <Text style={[styles.bentoMiniPillText, { color: '#9E6800' }]}>
                      {activeSmartPantryBowl.fillPercent}% đầy
                    </Text>
                  </View>
                </View>
                <Text style={styles.bentoBigStat}>
                  Còn {activeSmartPantryBowl.daysLeft} ngày
                </Text>
                <Text style={styles.bentoDesc} numberOfLines={2}>
                  {activeSmartPantryBowl.productName}
                </Text>
                <Text style={styles.bentoLinkCoral}>Đặt hạt 1 chạm →</Text>
              </View>
            </TactilePressable>

            {/* Cột phải: Thẻ Căn Cước 3D & Nhắc Thuốc Gia Đình */}
            <TactilePressable
              scaleTo={0.96}
              onPress={() => go(pendingDoses > 0 ? '/(tabs)/vet-care' : '/(tabs)/pets')}
              style={styles.bentoHalfWrap}
            >
              <View
                style={[
                  styles.bentoTile,
                  { backgroundColor: pendingDoses > 0 ? '#E8F9F6' : '#F4EEFF' },
                ]}
              >
                <View style={styles.bentoTopRow}>
                  <PetVectorIcon
                    name={pendingDoses > 0 ? 'vaccine-hero' : 'pet-id-collar'}
                    size={24}
                    color={QIAOMU_TOKENS.palette.inkPrimary}
                    secondaryColor={pendingDoses > 0 ? '#38B8A9' : '#9A6BFF'}
                  />
                  <View style={styles.bentoMiniPill}>
                    <Text
                      style={[
                        styles.bentoMiniPillText,
                        { color: pendingDoses > 0 ? '#1E7B70' : '#6D42C7' },
                      ]}
                    >
                      {pendingDoses > 0 ? `${pendingDoses} cữ thuốc` : 'QR Hologram'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.bentoBigStat}>
                  {pendingDoses > 0 ? 'Nhắc uống thuốc' : 'Căn cước 3D'}
                </Text>
                <Text style={styles.bentoDesc} numberOfLines={2}>
                  {pendingDoses > 0
                    ? 'Đồng bộ Ba Mẹ cùng chăm chống uống trùng liều'
                    : `Lật thẻ 3D xem mã vòng cổ & ${selectedPet.allergies.length} mục dị ứng`}
                </Text>
                <Text
                  style={[
                    styles.bentoLinkCoral,
                    { color: pendingDoses > 0 ? '#1E7B70' : '#6D42C7' },
                  ]}
                >
                  {pendingDoses > 0 ? 'Tick cữ thuốc →' : 'Lật thẻ 3D →'}
                </Text>
              </View>
            </TactilePressable>
          </View>
        </StaggerReveal>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: QIAOMU_TOKENS.palette.canvasWarm,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 118,
    gap: 16,
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greetingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  eyebrowGreeting: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.0,
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  customerName: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 18,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    letterSpacing: -0.3,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF4D4',
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#FCE3A4',
  },
  coinValue: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  bellCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#F0E4D8',
  },
  redDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF4F64',
  },
  quickDockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickDockCol: {
    width: '23.5%',
    alignItems: 'center',
  },
  squircleIcon: {
    width: 58,
    height: 58,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#B88967',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.09,
    shadowRadius: 10,
    elevation: 2,
  },
  quickLabel: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 12,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    marginTop: 6,
  },
  quickSub: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 10,
    fontWeight: '600',
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: 1,
  },
  dynamicIslandDark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#2E2118',
    borderRadius: 28,
    padding: 15,
    shadowColor: '#2E2118',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 6,
  },
  islandIconBubble: {
    width: 48,
    height: 48,
    borderRadius: 18,
    backgroundColor: '#E2FAF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  islandBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveGreenDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#41E0B5',
  },
  islandEyebrow: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#7CEAD0',
  },
  islandHeadline: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 14.5,
    fontWeight: '900',
    color: '#FFFBF6',
    marginTop: 2,
  },
  islandProgressTrack: {
    height: 5,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
    marginTop: 8,
  },
  islandProgressFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: '#49D8B9',
  },
  islandArrowPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 14,
  },
  islandArrowText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11,
    fontWeight: '800',
    color: '#FFE39F',
  },
  calmAppointmentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 15,
    borderWidth: 1,
    borderColor: '#F1E4D7',
    shadowColor: '#B88967',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 2,
  },
  calmBannerEyebrow: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  calmBannerTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 14.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    marginTop: 1,
  },
  calmBannerSub: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11.5,
    fontWeight: '600',
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: 2,
  },
  chevronCocoa: {
    fontSize: 24,
    fontWeight: '700',
    color: '#C2AB99',
  },
  bentoTwoCol: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 11,
  },
  bentoHalfWrap: {
    flex: 1,
  },
  bentoTile: {
    borderRadius: 26,
    padding: 15,
    minHeight: 152,
    justifyContent: 'space-between',
  },
  bentoTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bentoMiniPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  bentoMiniPillText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10,
    fontWeight: '800',
  },
  bentoBigStat: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 16.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    marginTop: 8,
  },
  bentoDesc: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '600',
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: 2,
  },
  bentoLinkCoral: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 11.5,
    fontWeight: '900',
    color: '#D65A47',
    marginTop: 8,
  },
});
