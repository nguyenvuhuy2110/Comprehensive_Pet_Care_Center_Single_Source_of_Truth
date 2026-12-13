import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  OrderFulfillmentType,
  PAWFECT_THEME,
  PRECHECK_FLAG_META,
  SPA_STAGE_TIMELINE,
  SpaStage,
} from '@pawfect/shared';
import {
  QIAOMU_TOKENS,
  QiaomuSubScreenHeader,
  StaggerReveal,
  TactilePressable,
} from '@/components/pawfect/AnimateUiPrimitives';
import { BoneAndPawConfetti } from '@/components/pawfect/BoneAndPawConfetti';
import { CatPawBeforeAfterSlider } from '@/components/pawfect/CatPawBeforeAfterSlider';
import { FullBleedPetSanctuary } from '@/components/pawfect/FullBleedPetSanctuary';
import { LiveSpaStageAnimator } from '@/components/pawfect/LiveSpaStageAnimator';
import { PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { SpaReportCardView } from '@/components/pawfect/SpaReportCardView';
import { usePawfectMobile } from '@/context/PawfectAppContext';

export default function LiveSpaTrackerTab() {
  const router = useRouter();
  const {
    activeSpaAppointment,
    setFulfillmentMode,
    confirmSpaPreCheckOneTap,
    cycleLiveSpaStagePreview,
    shareReportCardAndEarnCoins,
  } = usePawfectMobile();

  const [confettiKey, setConfettiKey] = useState(0);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const currentStage = activeSpaAppointment.currentSpaStage || SpaStage.CHECKED_IN;
  const activeIndex = Math.max(
    0,
    SPA_STAGE_TIMELINE.findIndex((s) => s.stage === currentStage),
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <BoneAndPawConfetti triggerKey={confettiKey} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <QiaomuSubScreenHeader
          eyebrow={`LIVE SPA • ${activeSpaAppointment.bookingCode}`}
          title="Phòng Tắm Spa 3D"
          onBack={() => router.push('/(tabs)')}
          rightSlot={
            <View style={styles.durationPill}>
              <Text style={styles.durationText}>
                {activeSpaAppointment.estimatedDurationMin} phút
              </Text>
            </View>
          }
        />

        <Text style={styles.branchSubText}>{activeSpaAppointment.branchName}</Text>

        {/* SÂN KHẤU BỒN TẮM XÀ PHÒNG 3D PIXAR */}
        <StaggerReveal index={0}>
          <FullBleedPetSanctuary
            petName={activeSpaAppointment.petName}
            species={activeSpaAppointment.petSpecies}
            breed={activeSpaAppointment.petBreed}
            weightKg={activeSpaAppointment.petWeightKg}
            mode="SPA_BATH"
          />
        </StaggerReveal>

        {/* 1. BIÊN BẢN KIỂM TRA DA/LÔNG 30 GIÂY TRƯỚC TẮM */}
        {activeSpaAppointment.preCheck && (
          <StaggerReveal
            index={1}
            style={[
              styles.cleanCard,
              {
                backgroundColor: activeSpaAppointment.preCheck.customerConfirmedAt
                  ? '#EAFBF7'
                  : '#FFF8E6',
              },
            ]}
          >
            <Text style={styles.cardTitle}>Biên Bản Kiểm Tra 30s Trước Tắm</Text>
            <View style={styles.flagsWrap}>
              {activeSpaAppointment.preCheck.flags.map((flag) => (
                <View key={flag} style={styles.flagPill}>
                  <Text style={styles.flagText}>{PRECHECK_FLAG_META[flag].labelVi}</Text>
                </View>
              ))}
            </View>
            {activeSpaAppointment.preCheck.staffNote && (
              <Text style={styles.noteText}>
                Ghi chú Groomer: &ldquo;{activeSpaAppointment.preCheck.staffNote}&rdquo;
              </Text>
            )}

            {activeSpaAppointment.preCheck.customerConfirmedAt ? (
              <Text style={styles.confirmedBadge}>
                ✓ Ba Mẹ đã xác nhận tình trạng da lông trước tắm (Đã báo sang iPad Groomer!)
              </Text>
            ) : (
              <TactilePressable
                haptic="medium"
                onPress={confirmSpaPreCheckOneTap}
                style={styles.mintBtn}
              >
                <Text style={styles.mintBtnText}>Ba Mẹ Đã Xem &amp; Xác Nhận 1 Chạm</Text>
              </TactilePressable>
            )}
          </StaggerReveal>
        )}

        {/* 2. THANH TIẾN TRÌNH 5 BƯỚC REALTIME TỪ PHÒNG SPA */}
        <StaggerReveal index={2} style={styles.cleanCard}>
          <View style={styles.pawStepper}>
            {SPA_STAGE_TIMELINE.map((item, idx) => {
              const reached = idx <= activeIndex;
              const isCurrent = idx === activeIndex;
              return (
                <View
                  key={item.stage}
                  style={[
                    styles.pawStepNode,
                    reached ? styles.pawStepNodeReached : null,
                    isCurrent ? styles.pawStepNodeCurrent : null,
                  ]}
                >
                  <PetVectorIcon
                    name={idx === 1 ? 'sponge-foam' : idx === 2 ? 'hair-dryer' : 'spa-scissors'}
                    size={18}
                    color={reached ? QIAOMU_TOKENS.palette.inkPrimary : '#B9A392'}
                  />
                  <Text style={styles.stepMiniLabel}>B.{item.stepIndex}</Text>
                </View>
              );
            })}
          </View>

          <LiveSpaStageAnimator
            petName={activeSpaAppointment.petName}
            species={activeSpaAppointment.petSpecies}
            stage={currentStage}
          />

          <TactilePressable
            haptic="selection"
            onPress={cycleLiveSpaStagePreview}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>Xem thử hiệu ứng bước tiếp theo</Text>
          </TactilePressable>
        </StaggerReveal>

        {/* 3. GOM ĐƠN ĐÓN BÉ SPA (-5% + 0Đ SHIP) */}
        <StaggerReveal index={3} style={[styles.cleanCard, { backgroundColor: '#FFF7E3' }]}>
          <Text style={styles.cardTitle}>
            Tiện Tay Gom Đơn Nhận Lúc Đón {activeSpaAppointment.petName} (-5%)
          </Text>
          <Text style={styles.noteText}>
            Chọn thêm Hạt/Cát/Đồ chơi để Lễ tân gói sẵn tại quầy lúc đón bé — Giảm ngay 5% &amp;
            0đ phí giao hàng!
          </Text>
          <TactilePressable
            haptic="medium"
            onPress={() => {
              setFulfillmentMode(OrderFulfillmentType.SPA_PICKUP_BUNDLE);
              router.push('/(tabs)/shop');
            }}
            style={styles.coralBtn}
          >
            <Text style={styles.coralBtnText}>Chọn Đồ Gói Sẵn Ở Quầy (-5% Ngay)</Text>
          </TactilePressable>
        </StaggerReveal>

        {/* 4. THANH KÉO BEFORE / AFTER */}
        <StaggerReveal index={4} style={styles.cleanCard}>
          <Text style={styles.cardTitle}>Kéo Xem Diện Mạo Before / After</Text>
          <CatPawBeforeAfterSlider
            petName={activeSpaAppointment.petName}
            species={activeSpaAppointment.petSpecies}
            styleName={activeSpaAppointment.groomingStyleName}
          />
        </StaggerReveal>

        {/* 5. PHIẾU BÉ NGOAN ĐI SPA */}
        {activeSpaAppointment.spaReportCard && (
          <>
            <SpaReportCardView
              petName={activeSpaAppointment.petName}
              reportCard={activeSpaAppointment.spaReportCard}
              onShareEarnCoins={async () => {
                const msg = await shareReportCardAndEarnCoins();
                setConfettiKey((k) => k + 1);
                setShareFeedback(msg);
              }}
            />
            {shareFeedback && (
              <View style={styles.rewardToast}>
                <Text style={styles.rewardToastText}>{shareFeedback}</Text>
              </View>
            )}
          </>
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
    paddingTop: 8,
    paddingBottom: 118,
    gap: 13,
  },
  branchSubText: {
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 12,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: -6,
  },
  durationPill: {
    backgroundColor: '#F3EBFF',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 99,
  },
  durationText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 11.5,
    fontWeight: '900',
    color: '#6D42C7',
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
  cardTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 15.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    marginBottom: 8,
  },
  flagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  flagPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  flagText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11.5,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  noteText: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12.5,
    color: QIAOMU_TOKENS.palette.inkPrimary,
    lineHeight: 18,
  },
  confirmedBadge: {
    marginTop: 8,
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12,
    fontWeight: '800',
    color: '#1E7B70',
  },
  mintBtn: {
    marginTop: 10,
    height: 44,
    borderRadius: 22,
    backgroundColor: QIAOMU_TOKENS.palette.mintAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mintBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
  },
  coralBtn: {
    marginTop: 10,
    height: 44,
    borderRadius: 22,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coralBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
  },
  secondaryBtn: {
    marginTop: 12,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F6EFE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    color: QIAOMU_TOKENS.palette.inkPrimary,
    fontSize: 12.5,
    fontWeight: '800',
  },
  pawStepper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  pawStepNode: {
    width: 52,
    height: 54,
    borderRadius: 16,
    backgroundColor: '#FFFBF7',
    borderWidth: 1.5,
    borderColor: '#EFE4D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pawStepNodeReached: {
    backgroundColor: '#FFF1EC',
    borderColor: QIAOMU_TOKENS.palette.coralPrimary,
  },
  pawStepNodeCurrent: {
    transform: [{ scale: 1.07 }],
  },
  stepMiniLabel: {
    marginTop: 3,
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 10,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  rewardToast: {
    backgroundColor: '#FFF6DC',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
  },
  rewardToastText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
});
