import React from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { PAWFECT_THEME, SPA_STAGE_TIMELINE } from '@pawfect/shared';
import { FullBleedPetSanctuary } from '@/components/pawfect/FullBleedPetSanctuary';
import { PawfectLogoMark, PetIconName, PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { PetBubbleSwitcher } from '@/components/pawfect/PetBubbleSwitcher';
import { usePawfectMobile } from '@/context/PawfectAppContext';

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
    unreadNotificationCount,
  } = usePawfectMobile();

  const currentStageIdx = Math.max(
    0,
    SPA_STAGE_TIMELINE.findIndex((s) => s.stage === activeSpaAppointment.currentSpaStage),
  );
  const currentStage = SPA_STAGE_TIMELINE[currentStageIdx] || SPA_STAGE_TIMELINE[1];

  function go(path: string) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(path as '/(tabs)/booking');
  }

  const quickActions: {
    label: string;
    icon: PetIconName;
    bg: string;
    accent: string;
    href: string;
  }[] = [
    {
      label: 'Đặt Spa',
      icon: 'spa-scissors',
      bg: '#FFECE7',
      accent: '#FF8A7A',
      href: '/(tabs)/booking',
    },
    {
      label: 'Bác sĩ & SOS',
      icon: 'vet-stethoscope',
      bg: '#E6F8F5',
      accent: '#49B3A7',
      href: '/(tabs)/vet-care',
    },
    {
      label: 'Cửa hàng',
      icon: 'pet-bowl',
      bg: '#FFF6DB',
      accent: '#E0A224',
      href: '/(tabs)/shop',
    },
    {
      label: 'Thẻ Pet ID',
      icon: 'pet-id-collar',
      bg: '#F3ECFF',
      accent: '#9A6BFF',
      href: '/(tabs)/pets',
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. THANH HEADER TỐI GIẢN, THOÁNG MẮT CHUẨN iOS HIG */}
        <View style={styles.headerBar}>
          <Pressable onPress={() => go('/(tabs)/profile')} style={styles.greetingLeft}>
            <PawfectLogoMark size={38} />
            <View>
              <Text style={styles.smallGreeting}>Xin chào,</Text>
              <Text style={styles.customerName}>{user?.fullName || 'Khách hàng'}</Text>
            </View>
          </Pressable>

          <View style={styles.headerRight}>
            <Pressable onPress={() => go('/(tabs)/loyalty')} style={styles.coinPill}>
              <PetVectorIcon name="bone-coin" size={17} />
              <Text style={styles.coinValue}>{user?.pawCoins ?? 0}</Text>
            </Pressable>

            <Pressable onPress={() => go('/(tabs)/notifications')} style={styles.bellCircle}>
              <PetVectorIcon
                name="bell-chime"
                size={19}
                color={PAWFECT_THEME.colors.textCocoa}
                secondaryColor={PAWFECT_THEME.colors.primaryPeachPaw}
              />
              {unreadNotificationCount > 0 && <View style={styles.redDot} />}
            </Pressable>
          </View>
        </View>

        {/* 2. CHỌN BÉ NHANH (CHỈ HIỆN GỌN GÀNG TRÊN 1 HÀNG) */}
        <PetBubbleSwitcher
          pets={pets}
          selectedPetId={selectedPet.id}
          onSelect={selectPet}
        />

        {/* 3. TRỌNG TÂM DUY NHẤT: CĂN PHÒNG THÚ CƯNG 3D CLAY PIXAR TRÀN VIỀN */}
        <FullBleedPetSanctuary
          petName={selectedPet.name}
          species={selectedPet.species}
          breed={selectedPet.breed}
          weightKg={selectedPet.weightKg}
          mode="ROOM"
        />

        {/* 4. HÀNG 4 NÚT TRÒN LỐI TẮT THOÁNG ĐÃNG (PHONG CÁCH FINCH / APPLE HIG) */}
        <View style={styles.quickCirclesRow}>
          {quickActions.map((item) => (
            <Pressable
              key={item.label}
              onPress={() => go(item.href)}
              style={({ pressed }) => [
                styles.quickActionCol,
                pressed ? { transform: [{ scale: 0.93 }] } : null,
              ]}
            >
              <View style={[styles.circleButton, { backgroundColor: item.bg }]}>
                <PetVectorIcon
                  name={item.icon}
                  size={25}
                  color={PAWFECT_THEME.colors.textCocoa}
                  secondaryColor={item.accent}
                />
              </View>
              <Text style={styles.quickLabel}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* 5. THẺ NGỮ CẢNH ĐỘNG (LIVE ACTIVITY): HỢP LOGIC 100% THEO ĐÚNG TRẠNG THÁI CỦA BÉ ĐANG CHỌN */}
        {hasActiveSpaForSelectedPet ? (
          <Pressable
            onPress={() => go('/(tabs)/spa-tracker')}
            style={({ pressed }) => [
              styles.liveActivityCard,
              pressed ? { opacity: 0.94 } : null,
            ]}
          >
            <View style={styles.liveIconCircle}>
              <PetVectorIcon
                name="bath-tub"
                size={23}
                color="#1E7B70"
                secondaryColor="#5EC2B7"
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.liveTopLine}>
                <Text style={styles.liveTag}>TRỰC TIẾP TẠI TIỆM • BƯỚC {currentStage.stepIndex}/5</Text>
              </View>
              <Text style={styles.liveHeadline}>
                {selectedPet.name}: {currentStage.titleVi}
              </Text>
              <View style={styles.liveTrack}>
                <View
                  style={[
                    styles.liveTrackFill,
                    { width: `${(currentStage.stepIndex / 5) * 100}%` },
                  ]}
                />
              </View>
            </View>
            <Text style={styles.chevronArrow}>›</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => go('/(tabs)/booking')}
            style={({ pressed }) => [
              styles.calmHomeCard,
              pressed ? { opacity: 0.94 } : null,
            ]}
          >
            <View style={[styles.liveIconCircle, { backgroundColor: '#FFF1EB' }]}>
              <PetVectorIcon
                name="spa-scissors"
                size={22}
                color={PAWFECT_THEME.colors.textCocoa}
                secondaryColor={PAWFECT_THEME.colors.primaryPeachPaw}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.liveHeadline}>
                Hôm nay {selectedPet.name} đang thư giãn ở nhà
              </Text>
              <Text style={styles.calmSub}>
                Đặt lịch tắm thảo dược khung Happy Hour giảm ngay 15%
              </Text>
            </View>
            <Text style={styles.chevronArrow}>›</Text>
          </Pressable>
        )}

        {/* 6. NHẮC NHẸ TỦ HẠT KHI SẮP HẾT (CHỈ 1 DÒNG MẢNH TINH TẾ) */}
        {activeSmartPantryBowl.daysLeft <= 7 && (
          <Pressable onPress={() => go('/(tabs)/shop')} style={styles.pantrySlimPill}>
            <PetVectorIcon name="pet-bowl" size={18} color="#8F5F00" secondaryColor="#FFC857" />
            <Text style={styles.pantrySlimText} numberOfLines={1}>
              Bát hạt của {selectedPet.name} còn {activeSmartPantryBowl.daysLeft} ngày • Đặt lại 1
              chạm
            </Text>
            <Text style={styles.pantrySlimCta}>Mua ngay</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFBF6',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 116,
    gap: 18,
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
  smallGreeting: {
    fontSize: 12,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
  },
  customerName: {
    fontSize: 17,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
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
    backgroundColor: '#FFF5D6',
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 19,
  },
  coinValue: {
    fontSize: 13,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  bellCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#C5957B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  redDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF5C6C',
  },
  quickCirclesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  quickActionCol: {
    alignItems: 'center',
    gap: 7,
    width: '23%',
  },
  circleButton: {
    width: 60,
    height: 60,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#C5957B',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 2,
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
    textAlign: 'center',
  },
  liveActivityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 16,
    shadowColor: '#8FC7BF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 4,
  },
  calmHomeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 16,
    shadowColor: '#C5957B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 3,
  },
  liveIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 18,
    backgroundColor: '#E5F8F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveTag: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
    color: '#238C80',
  },
  liveHeadline: {
    fontSize: 14.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
    marginTop: 2,
  },
  calmSub: {
    fontSize: 12,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
    marginTop: 2,
  },
  liveTrack: {
    height: 6,
    borderRadius: 99,
    backgroundColor: '#E6F5F2',
    overflow: 'hidden',
    marginTop: 8,
  },
  liveTrackFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: '#48B5A8',
  },
  chevronArrow: {
    fontSize: 24,
    fontWeight: '600',
    color: '#C5B0A0',
  },
  pantrySlimPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#FFF6DE',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 20,
  },
  pantrySlimText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  pantrySlimCta: {
    fontSize: 12,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
});
