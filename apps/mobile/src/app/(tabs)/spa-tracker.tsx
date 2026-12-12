import React, { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  OrderFulfillmentType,
  PAWFECT_THEME,
  PRECHECK_FLAG_META,
  SPA_STAGE_TIMELINE,
  SpaStage,
} from '@pawfect/shared';
import { BoneAndPawConfetti } from '@/components/pawfect/BoneAndPawConfetti';
import { CatPawBeforeAfterSlider } from '@/components/pawfect/CatPawBeforeAfterSlider';
import { ChubbyCard } from '@/components/pawfect/ChubbyCard';
import { JellyPawButton } from '@/components/pawfect/JellyPawButton';
import { LiveSpaStageAnimator } from '@/components/pawfect/LiveSpaStageAnimator';
import { Pet3DInteractiveStage } from '@/components/pawfect/Pet3DInteractiveStage';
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
  const activeIndex = SPA_STAGE_TIMELINE.findIndex((s) => s.stage === currentStage);

  return (
    <SafeAreaView style={styles.safeArea}>
      <BoneAndPawConfetti triggerKey={confettiKey} />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <PetVectorIcon
              name="bath-tub"
              size={28}
              color={PAWFECT_THEME.colors.textCocoa}
              secondaryColor={PAWFECT_THEME.colors.secondaryMintBubble}
            />
            <View>
              <Text style={styles.pageTitle}>Phòng Tắm Spa 3D</Text>
              <Text style={styles.metaText}>
                Mã lịch: {activeSpaAppointment.bookingCode} • {activeSpaAppointment.branchName}
              </Text>
            </View>
          </View>
          <Text style={styles.durationBadge}>
            {activeSpaAppointment.estimatedDurationMin} phút
          </Text>
        </View>

        {/* SÂN KHẤU BỒN TẮM XÀ PHÒNG 3D TƯƠNG TÁC (CHÀ BỌT / XẢ VÒI SEN / SẤY SAO LẤP LÁNH) */}
        <Pet3DInteractiveStage
          petName={activeSpaAppointment.petName}
          species={activeSpaAppointment.petSpecies}
          breed={activeSpaAppointment.petBreed}
          equippedFrameCode="PINK_RIBBON_SPA"
          mode="SPA_BATH"
          height={295}
        />

        {/* 1. BIÊN BẢN KIỂM TRA DA/LÔNG 30 GIÂY TRƯỚC SPA */}
        {activeSpaAppointment.preCheck && (
          <ChubbyCard
            backgroundColor={
              activeSpaAppointment.preCheck.customerConfirmedAt
                ? PAWFECT_THEME.colors.secondaryMintSoft
                : PAWFECT_THEME.colors.accentButterSoft
            }
          >
            <Text style={styles.cardTitle}>📋 Biên Bản Kiểm Tra 30s Trước Tắm</Text>
            <View style={styles.flagsWrap}>
              {activeSpaAppointment.preCheck.flags.map((flag) => (
                <View key={flag} style={styles.flagPill}>
                  <Text style={styles.flagText}>
                    {PRECHECK_FLAG_META[flag].emoji} {PRECHECK_FLAG_META[flag].labelVi}
                  </Text>
                </View>
              ))}
            </View>
            {activeSpaAppointment.preCheck.staffNote && (
              <Text style={styles.noteText}>
                💬 Ghi chú của cô Groomer: &ldquo;{activeSpaAppointment.preCheck.staffNote}&rdquo;
              </Text>
            )}

            {activeSpaAppointment.preCheck.customerConfirmedAt ? (
              <Text style={styles.confirmedBadge}>
                ✅ Ba Mẹ đã xác nhận tình trạng da lông trước tắm
              </Text>
            ) : (
              <JellyPawButton
                variant="mint"
                emoji="👍"
                label="Ba Mẹ Đã Xem & Xác Nhận 1 Chạm"
                onPress={confirmSpaPreCheckOneTap}
                style={{ marginTop: 10 }}
              />
            )}
          </ChubbyCard>
        )}

        {/* 2. THANH TIẾN TRÌNH 5 BƯỚC DẤU CHÂN & HOẠT ẢNH BỌT TẮM / SAO LẤP LÁNH */}
        <ChubbyCard>
          <View style={styles.pawStepper}>
            {SPA_STAGE_TIMELINE.map((item, idx) => {
              const reached = idx <= activeIndex;
              const isCurrent = idx === activeIndex;
              return (
                <View
                  key={item.stage}
                  style={[
                    styles.pawStepNode,
                    reached ? styles.pawStepNodeReached : undefined,
                    isCurrent ? styles.pawStepNodeCurrent : undefined,
                  ]}
                >
                  <Text style={{ fontSize: 19 }}>{isCurrent ? item.emoji : '🐾'}</Text>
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

          <JellyPawButton
            variant="peach"
            emoji="✨"
            label="Mô phỏng chuyển bước Spa tiếp theo"
            onPress={cycleLiveSpaStagePreview}
            style={{ marginTop: 12 }}
          />
        </ChubbyCard>

        {/* BANNER THÔNG MINH ĐỢT 5: GOM ĐƠN SHOP NHẬN NGAY LÚC ĐÓN BÉ ĐI SPA (-5% + 0Đ SHIP) */}
        <ChubbyCard backgroundColor={PAWFECT_THEME.colors.accentButterSoft}>
          <Text style={styles.cardTitle}>
            🛍️ Tiện Tay Gom Đơn Nhận Lúc Đón {activeSpaAppointment.petName}!
          </Text>
          <Text style={styles.noteText}>
            Trong lúc chờ bé tắm thơm, Ba Mẹ chọn thêm Hạt/Cát/Đồ chơi để Lễ tân gói sẵn ở quầy lúc
            đón bé nhé — Giảm ngay 5% &amp; 0đ phí ship!
          </Text>
          <JellyPawButton
            variant="mint"
            emoji="🥣"
            label="Chọn Đồ Gói Sẵn Ở Quầy (-5% Ngay)"
            onPress={() => {
              setFulfillmentMode(OrderFulfillmentType.SPA_PICKUP_BUNDLE);
              router.push('/(tabs)/shop');
            }}
            style={{ marginTop: 10 }}
          />
        </ChubbyCard>

        {/* 3. THANH KÉO BÀN CHÂN MÈO XEM ẢNH BEFORE / AFTER DÁN STICKER */}
        <ChubbyCard>
          <Text style={styles.cardTitle}>📸 Kéo Bàn Chân Mèo Xem Before / After</Text>
          <CatPawBeforeAfterSlider
            petName={activeSpaAppointment.petName}
            species={activeSpaAppointment.petSpecies}
            styleName={activeSpaAppointment.groomingStyleName}
          />
        </ChubbyCard>

        {/* 4. THIỆP "PHIẾU BÉ NGOAN ĐI SPA" ĐÓNG DẤU BÔNG HOA HỒNG */}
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

        {/* 5. ĐÁNH GIÁ SAO & NHẬN XÉT CHO CHUYÊN VIÊN GROOMER / BÁC SĨ */}
        <ChubbyCard>
          <Text style={styles.cardTitle}>⭐ Đánh Giá Chuyên Viên Spa &amp; Nhận +5 Paw Coins</Text>
          <Text style={styles.metaText}>
            Hài lòng với tay nghề của {activeSpaAppointment.assignedStaffName || 'Chuyên viên Spa'}?
            Gửi đánh giá sao xác thực để ghi nhận KPI cho thợ và nhận thêm xu xương thưởng nhé!
          </Text>
          <JellyPawButton
            emoji="🌟"
            label="Chấm Sao & Viết Nhận Xét Ngay"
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
  content: {
    padding: 18,
    paddingBottom: 116,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  metaText: {
    fontSize: 12,
    color: PAWFECT_THEME.colors.textLatte,
    fontWeight: '600',
  },
  durationBadge: {
    backgroundColor: PAWFECT_THEME.colors.accentLavenderSoft,
    color: PAWFECT_THEME.colors.textCocoa,
    fontWeight: '800',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: PAWFECT_THEME.radii.pill,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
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
  },
  flagText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  noteText: {
    fontSize: 12.5,
    color: PAWFECT_THEME.colors.textCocoa,
    lineHeight: 18,
  },
  confirmedBadge: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  pawStepper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  pawStepNode: {
    width: 52,
    height: 56,
    borderRadius: 16,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pawStepNodeReached: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  pawStepNodeCurrent: {
    transform: [{ scale: 1.07 }],
  },
  stepMiniLabel: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  rewardToast: {
    backgroundColor: PAWFECT_THEME.colors.accentButterSoft,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
  },
  rewardToastText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
});
