import React from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { PAWFECT_THEME, SPA_STAGE_TIMELINE } from '@pawfect/shared';
import { Pet3DInteractiveStage } from '@/components/pawfect/Pet3DInteractiveStage';
import { PawfectLogoMark, PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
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
    activeSmartPantryBowl,
    unreadNotificationCount,
    reviewableAppointments,
  } = usePawfectMobile();

  const currentStageIdx = Math.max(
    0,
    SPA_STAGE_TIMELINE.findIndex((s) => s.stage === activeSpaAppointment.currentSpaStage),
  );
  const currentStage = SPA_STAGE_TIMELINE[currentStageIdx] || SPA_STAGE_TIMELINE[1];
  const pendingReviews = reviewableAppointments.filter((r) => !r.existingReview).length;

  function navTo(path: string) {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(path as '/(tabs)/pets');
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. HEADER THƯƠNG HIỆU PAWFECT CARE + CHUÔNG VECTOR + VÍ XU XƯƠNG */}
        <View style={styles.topHeader}>
          <View style={styles.brandLeft}>
            <PawfectLogoMark size={44} />
            <View>
              <Text style={styles.brandCaption}>PAWFECT CARE STUDIO</Text>
              <Text style={styles.userName}>{user?.fullName || 'Gia đình Thảo Vy'}</Text>
            </View>
          </View>

          <View style={styles.topRightPills}>
            <Pressable
              onPress={() => navTo('/(tabs)/notifications')}
              style={styles.glassIconPill}
            >
              <PetVectorIcon
                name="bell-chime"
                size={20}
                color={PAWFECT_THEME.colors.textCocoa}
                secondaryColor={PAWFECT_THEME.colors.primaryPeachPaw}
              />
              {unreadNotificationCount > 0 && (
                <View style={styles.badgeCountDot}>
                  <Text style={styles.badgeCountText}>{unreadNotificationCount}</Text>
                </View>
              )}
            </Pressable>

            <Pressable onPress={() => navTo('/(tabs)/loyalty')} style={styles.coinClayPill}>
              <PetVectorIcon name="bone-coin" size={19} />
              <Text style={styles.coinText}>{user?.pawCoins ?? 340}</Text>
            </Pressable>
          </View>
        </View>

        {/* 2. THANH BONG BÓNG CHUYỂN NHANH BÉ ĐANG CHỌN */}
        <PetBubbleSwitcher
          pets={pets}
          selectedPetId={selectedPet.id}
          onSelect={selectPet}
        />

        {/* 3. SÂN KHẤU THÚ CƯNG 3D ĐẤT SÉT MỀM TƯƠNG TÁC 6 CỬ CHỈ VẬT LÝ */}
        <Pet3DInteractiveStage
          petName={selectedPet.name}
          species={selectedPet.species}
          breed={selectedPet.breed}
          equippedFrameCode={selectedPet.equippedFrameCode || 'ROYAL_BOSS_CROWN'}
          mode="ROOM"
          height={315}
        />

        {/* 4. LƯỚI BENTO GRID 2x2 CHUẨN UI/UX PRO MAX (KHÔNG EMOJI THÔ, ĐỘ NỔI CLAYMORPHISM) */}
        <View style={styles.bentoGrid}>
          {/* Ô Bento 1: Phòng Tắm Spa 3D & Tiến trình 5 bước */}
          <Pressable
            onPress={() => navTo('/(tabs)/spa-tracker')}
            style={styles.bentoCol}
          >
            <LinearGradient
              colors={['#E6FAF7', '#FFFFFF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.bentoTile, styles.mintBorder]}
            >
              <View style={styles.tileTopRow}>
                <View style={[styles.tileIconBox, { backgroundColor: '#D4F5EF' }]}>
                  <PetVectorIcon
                    name="bath-tub"
                    size={22}
                    color="#1E7B70"
                    secondaryColor="#5EC2B7"
                  />
                </View>
                <View style={styles.stepPillMint}>
                  <Text style={styles.stepPillMintText}>Bước {currentStage.stepIndex}/5</Text>
                </View>
              </View>

              <Text style={styles.tileTitle}>Phòng Tắm 3D</Text>
              <Text style={styles.tileSubtitle} numberOfLines={2}>
                {currentStage.titleVi} • Chạm để tự tay chà bọt 3D cho {selectedPet.name}
              </Text>

              <View style={styles.miniProgressTrack}>
                <View
                  style={[
                    styles.miniProgressFill,
                    { width: `${(currentStage.stepIndex / 5) * 100}%` },
                  ]}
                />
              </View>
            </LinearGradient>
          </Pressable>

          {/* Ô Bento 2: Thẻ Căn Cước Pet ID 3D Ánh Kim Hologram */}
          <Pressable
            onPress={() => navTo('/(tabs)/pets')}
            style={styles.bentoCol}
          >
            <LinearGradient
              colors={['#FFEEE9', '#FFFFFF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.bentoTile, styles.peachBorder]}
            >
              <View style={styles.tileTopRow}>
                <View style={[styles.tileIconBox, { backgroundColor: '#FFE0D8' }]}>
                  <PetVectorIcon
                    name="pet-id-collar"
                    size={22}
                    color={PAWFECT_THEME.colors.textCocoa}
                    secondaryColor={PAWFECT_THEME.colors.primaryPeachPaw}
                  />
                </View>
                <View style={styles.holoTag}>
                  <Text style={styles.holoTagText}>HOLO 3D</Text>
                </View>
              </View>

              <Text style={styles.tileTitle}>Căn Cước {selectedPet.name}</Text>
              <Text style={styles.tileSubtitle} numberOfLines={2}>
                {selectedPet.allergies.length > 0
                  ? `Cảnh báo dị ứng: ${selectedPet.allergies.map((a) => a.allergenName).join(', ')}`
                  : `${selectedPet.weightKg} kg • Vòng cổ QR chống lạc`}
              </Text>
              <Text style={styles.tileLinkPeach}>Lật thẻ Hologram →</Text>
            </LinearGradient>
          </Pressable>

          {/* Ô Bento 3: Bát Hạt Smart Pantry & Kệ Hàng Lọc Dị Ứng */}
          <Pressable
            onPress={() => navTo('/(tabs)/shop')}
            style={styles.bentoCol}
          >
            <LinearGradient
              colors={['#FFF7DE', '#FFFFFF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.bentoTile, styles.butterBorder]}
            >
              <View style={styles.tileTopRow}>
                <View style={[styles.tileIconBox, { backgroundColor: '#FFEEC2' }]}>
                  <PetVectorIcon
                    name="pet-bowl"
                    size={22}
                    color="#8F5F00"
                    secondaryColor="#FFC857"
                  />
                </View>
                <View style={styles.pantryDaysPill}>
                  <Text style={styles.pantryDaysText}>
                    Còn {activeSmartPantryBowl.daysLeft} ngày
                  </Text>
                </View>
              </View>

              <Text style={styles.tileTitle}>Tủ Hạt Thông Minh</Text>
              <Text style={styles.tileSubtitle} numberOfLines={2}>
                Mức hạt còn {activeSmartPantryBowl.fillPercent}% • Đã lọc dị ứng riêng cho{' '}
                {selectedPet.name}
              </Text>
              <Text style={styles.tileLinkButter}>Gom đơn đón bé -5% →</Text>
            </LinearGradient>
          </Pressable>

          {/* Ô Bento 4: Đọc Vị Triệu Chứng 30s & Cấp Cứu SOS */}
          <Pressable
            onPress={() => navTo('/(tabs)/vet-care')}
            style={styles.bentoCol}
          >
            <LinearGradient
              colors={['#FFE9EC', '#FFFFFF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.bentoTile, styles.sosBorder]}
            >
              <View style={styles.tileTopRow}>
                <View style={[styles.tileIconBox, { backgroundColor: '#FFD6DC' }]}>
                  <PetVectorIcon name="sos-shield" size={22} />
                </View>
                <View style={styles.sosLivePill}>
                  <Text style={styles.sosLiveText}>24/7 SOS</Text>
                </View>
              </View>

              <Text style={styles.tileTitle}>Bác Sĩ &amp; Sơ Cứu</Text>
              <Text style={styles.tileSubtitle} numberOfLines={2}>
                Đèn giao thông triệu chứng 30s, nhắc thuốc gia đình &amp; gọi cấp cứu
              </Text>
              <Text style={styles.tileLinkSos}>Mở trợ lý y tế →</Text>
            </LinearGradient>
          </Pressable>
        </View>

        {/* 5. THANH TIỆN ÍCH ĐÔI: GÓC ÂM THANH 432HZ & ĐÁNH GIÁ SAO (+5 PAW COINS) */}
        <View style={styles.utilityStrip}>
          <Pressable
            onPress={() => navTo('/(tabs)/soundboard')}
            style={styles.utilityCard}
          >
            <View style={[styles.utilIconWrap, { backgroundColor: '#FFF5D6' }]}>
              <PetVectorIcon name="sound-duck" size={22} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.utilTitle}>Gọi Boss &amp; Nhạc 432Hz</Text>
              <Text style={styles.utilSub}>Chít chít nhìn Camera • Dỗ đi xe</Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => navTo('/(tabs)/notifications')}
            style={styles.utilityCard}
          >
            <View style={[styles.utilIconWrap, { backgroundColor: '#F3ECFF' }]}>
              <PetVectorIcon
                name="star-medal"
                size={22}
                secondaryColor={PAWFECT_THEME.colors.primaryPeachPaw}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.utilTitle}>Đánh Giá Dịch Vụ</Text>
              <Text style={styles.utilSub}>
                {pendingReviews > 0
                  ? `${pendingReviews} buổi chờ chấm (+5 Xu)`
                  : 'Xem lịch sử & nhắc nhở'}
              </Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 112,
    gap: 14,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  brandCaption: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.9,
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  userName: {
    fontSize: 17.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  topRightPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  glassIconPill: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#F3E5D8',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#C5957B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  badgeCountDot: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: PAWFECT_THEME.colors.dangerBerryNose,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeCountText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  coinClayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF5D6',
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: '#FFE08A',
    shadowColor: '#D9A738',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 3,
  },
  coinText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  bentoCol: {
    width: '48.3%',
  },
  bentoTile: {
    borderRadius: 24,
    padding: 15,
    minHeight: 156,
    justifyContent: 'space-between',
    borderWidth: 1.5,
    shadowColor: '#C5957B',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 4,
  },
  mintBorder: {
    borderColor: '#C8F0EA',
  },
  peachBorder: {
    borderColor: '#FFD8CF',
  },
  butterBorder: {
    borderColor: '#FFE6A3',
  },
  sosBorder: {
    borderColor: '#FFC9D0',
  },
  tileTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tileIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPillMint: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 99,
  },
  stepPillMintText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#1E7B70',
  },
  holoTag: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 99,
  },
  holoTagText: {
    fontSize: 10,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  pantryDaysPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 99,
  },
  pantryDaysText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#9C6B00',
  },
  sosLivePill: {
    backgroundColor: '#FF5C6C',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 99,
  },
  sosLiveText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    marginTop: 8,
  },
  tileSubtitle: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
    marginTop: 3,
  },
  miniProgressTrack: {
    height: 6,
    borderRadius: 99,
    backgroundColor: '#DCF3EF',
    overflow: 'hidden',
    marginTop: 8,
  },
  miniProgressFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: '#48B5A8',
  },
  tileLinkPeach: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
    marginTop: 6,
  },
  tileLinkButter: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#9C6B00',
    marginTop: 6,
  },
  tileLinkSos: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.dangerBerryNose,
    marginTop: 6,
  },
  utilityStrip: {
    flexDirection: 'row',
    gap: 10,
  },
  utilityCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    shadowColor: '#C5957B',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
  },
  utilIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  utilTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  utilSub: {
    fontSize: 10.5,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
    marginTop: 1,
  },
});
