import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PAWFECT_THEME, SPA_STAGE_TIMELINE } from '@pawfect/shared';
import { ChubbyCard } from '@/components/pawfect/ChubbyCard';
import { InteractiveMascotHeader } from '@/components/pawfect/InteractiveMascotHeader';
import { JellyPawButton } from '@/components/pawfect/JellyPawButton';
import { PetBubbleSwitcher } from '@/components/pawfect/PetBubbleSwitcher';
import { usePawfectMobile } from '@/context/PawfectAppContext';

export default function CustomerHomeTab() {
  const router = useRouter();
  const {
    user,
    pets,
    selectedPet,
    selectPet,
    unreadNotificationCount,
    reviewableAppointments,
  } = usePawfectMobile();
  const [activeSpaStep, setActiveSpaStep] = useState(1);

  const currentStage = SPA_STAGE_TIMELINE[activeSpaStep];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Thanh tài khoản, Chuông Thông Báo & Xu thưởng Paw Coins */}
        <View style={styles.topUserBar}>
          <View>
            <Text style={styles.welcomeSmall}>Xin chào gia đình ấm áp,</Text>
            <Text style={styles.userName}>{user?.fullName || 'Khách hàng Pawfect'}</Text>
          </View>
          <View style={styles.topRightGroup}>
            <Pressable
              onPress={() => router.push('/(tabs)/notifications')}
              style={styles.bellBadge}
            >
              <Text style={styles.bellText}>
                🔔 {unreadNotificationCount > 0 ? unreadNotificationCount : ''}
              </Text>
            </Pressable>
            <View style={styles.coinBadge}>
              <Text style={styles.coinText}>🦴 {user?.pawCoins ?? 340} Xu</Text>
            </View>
          </View>
        </View>

        {/* Thanh bong bóng chuyển đổi nhanh "Bé đang chọn" */}
        <PetBubbleSwitcher
          pets={pets}
          selectedPetId={selectedPet.id}
          onSelect={selectPet}
        />

        {/* Linh vật sống theo giờ thật chào đúng tên bé đang chọn */}
        <InteractiveMascotHeader selectedPetName={selectedPet.name} />

        {/* Cảnh báo dị ứng & lối tắt xem Thẻ Căn Cước Pet ID 3D */}
        <ChubbyCard>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>🪪 Sổ sức khỏe của {selectedPet.name}</Text>
            <Text style={styles.qrBadge}>{selectedPet.qrTagCode}</Text>
          </View>
          <Text style={styles.bodyText}>
            Giống: {selectedPet.breed} • Cân nặng hiện tại: {selectedPet.weightKg} kg
          </Text>
          {selectedPet.allergies.length > 0 && (
            <View style={styles.allergyBox}>
              <Text style={styles.allergyText}>
                🚨 Đang bật bộ lọc chống dị ứng:{' '}
                {selectedPet.allergies.map((a) => a.allergenName).join(', ')}
              </Text>
            </View>
          )}
          <JellyPawButton
            emoji="🔄"
            label={`Mở Thẻ Căn Cước 3D của ${selectedPet.name}`}
            onPress={() => router.push('/(tabs)/pets')}
            style={{ marginTop: 12 }}
          />
          <JellyPawButton
            variant="berrySos"
            emoji="🚨"
            label="Đọc Vị Triệu Chứng 30s & Cấp Cứu SOS"
            onPress={() => router.push('/(tabs)/vet-care')}
            style={{ marginTop: 8 }}
          />
          <JellyPawButton
            variant="mint"
            emoji="🦆"
            label="Góc Âm Thanh Gọi Boss & Nhạc Đi Xe"
            onPress={() => router.push('/(tabs)/soundboard')}
            style={{ marginTop: 8 }}
          />
        </ChubbyCard>

        {/* Tiến trình Live Spa 5 Bước Dấu Chân */}
        <ChubbyCard>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>🫧 Tiến trình Spa của {selectedPet.name}</Text>
            <Text style={styles.mintPill}>Bước {currentStage.stepIndex}/5</Text>
          </View>

          <View style={styles.pawStepsRow}>
            {SPA_STAGE_TIMELINE.map((step, idx) => {
              const active = idx <= activeSpaStep;
              return (
                <View
                  key={step.stage}
                  style={[styles.pawCircle, active ? styles.pawCircleActive : undefined]}
                >
                  <Text style={styles.stepEmoji}>
                    {idx === activeSpaStep ? step.emoji : '🐾'}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.stageCaptionBox}>
            <Text style={styles.stageTitle}>
              {currentStage.emoji} {currentStage.titleVi}
            </Text>
            <Text style={styles.stageSubtitle}>{currentStage.cuteSubtitleVi}</Text>
          </View>

          <JellyPawButton
            variant="mint"
            emoji="✨"
            label="Mở Màn Hình Live Spa & Phiếu Bé Ngoan"
            onPress={() => router.push('/(tabs)/spa-tracker')}
          />
        </ChubbyCard>

        {/* Trung tâm Thông báo & Đánh giá Sao Chuyên viên / Bác sĩ */}
        <ChubbyCard>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>🔔 Nhắc nhở &amp; Đánh giá Dịch vụ</Text>
            <Text style={styles.qrBadge}>
              {unreadNotificationCount} mới •{' '}
              {reviewableAppointments.filter((r) => !r.existingReview).length} chờ chấm ⭐
            </Text>
          </View>
          <Text style={styles.bodyText}>
            Theo dõi giờ uống thuốc, lịch tiêm phòng, bát hạt sắp hết, hộp quà sinh nhật và chấm
            sao Groomer / Bác sĩ nhận ngay +5 Paw Coins!
          </Text>
          <JellyPawButton
            emoji="⭐"
            label="Mở Trung Tâm Thông Báo & Đánh Giá Sao"
            onPress={() => router.push('/(tabs)/notifications')}
            style={{ marginTop: 10 }}
          />
        </ChubbyCard>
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
    padding: 18,
    gap: 14,
  },
  topUserBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeSmall: {
    fontSize: 12,
    color: PAWFECT_THEME.colors.textLatte,
    fontWeight: '600',
  },
  userName: {
    fontSize: 17,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bellBadge: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: PAWFECT_THEME.radii.pill,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  bellText: {
    fontSize: 13,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  coinBadge: {
    backgroundColor: PAWFECT_THEME.colors.accentButterSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: PAWFECT_THEME.radii.pill,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.accentButterBiscuit,
  },
  coinText: {
    fontSize: 13,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  qrBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  bodyText: {
    fontSize: 13,
    color: PAWFECT_THEME.colors.textLatte,
  },
  allergyBox: {
    marginTop: 8,
    backgroundColor: PAWFECT_THEME.colors.dangerBerrySoft,
    padding: 10,
    borderRadius: 12,
  },
  allergyText: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.dangerBerryNose,
  },
  mintPill: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    color: PAWFECT_THEME.colors.secondaryMintDark,
    fontWeight: '800',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: PAWFECT_THEME.radii.pill,
  },
  pawStepsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  pawCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  pawCircleActive: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  stepEmoji: {
    fontSize: 20,
  },
  stageCaptionBox: {
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    gap: 4,
  },
  stageTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  stageSubtitle: {
    fontSize: 13,
    color: PAWFECT_THEME.colors.textLatte,
    lineHeight: 19,
  },
});
