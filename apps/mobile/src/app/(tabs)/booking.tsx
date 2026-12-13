import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { computeSpaQuoteForPet, PAWFECT_THEME } from '@pawfect/shared';
import {
  AnimatedCoinCounter,
  AnimatedSegmentedTabs,
  QIAOMU_TOKENS,
  StaggerReveal,
  TactilePressable,
} from '@/components/pawfect/AnimateUiPrimitives';
import { BoneAndPawConfetti } from '@/components/pawfect/BoneAndPawConfetti';
import { PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { PetBubbleSwitcher } from '@/components/pawfect/PetBubbleSwitcher';
import { usePawfectMobile } from '@/context/PawfectAppContext';

const BRANCH_OPTIONS = [
  {
    id: 'br-q1',
    name: 'Cơ sở Quận 1 (Flagship)',
    address: '128 Nguyễn Thị Minh Khai, Quận 1',
  },
  {
    id: 'br-td',
    name: 'Cơ sở Thảo Điền',
    address: '45 Xuân Thủy, Thảo Điền',
  },
  {
    id: 'br-q7',
    name: 'Cơ sở Phú Mỹ Hưng Q.7',
    address: '88 Nguyễn Lương Bằng, Quận 7',
  },
];

const TIME_SLOTS = [
  { label: '09:30', isHappyHour: true },
  { label: '11:00', isHappyHour: true },
  { label: '13:30', isHappyHour: true },
  { label: '15:30', isHappyHour: false },
  { label: '17:30', isHappyHour: false },
];

const GROOMER_OPTIONS = [
  { name: 'Master Groomer Lê Ngọc Mai', rating: '4.98', badge: 'Chuyên Poodle & Mèo Anh' },
  { name: 'Senior Stylist Minh Khôi', rating: '4.94', badge: 'Tỉa kéo tay Hàn Quốc' },
];

type WizardStepKey = 'step1' | 'step2' | 'step3';

export default function SpaBookingWizardTab() {
  const router = useRouter();
  const {
    pets,
    selectedPet,
    selectPet,
    spaServices,
    lookbookStyles,
    familyComboPass,
    bookNewSpaSession,
  } = usePawfectMobile();

  const [wizardStep, setWizardStep] = useState<WizardStepKey>('step1');
  const [branchId, setBranchId] = useState(BRANCH_OPTIONS[0].id);
  const [serviceId, setServiceId] = useState(spaServices[1]?.id || spaServices[0].id);
  const [selectedStyleId, setSelectedStyleId] = useState<string | null>(
    lookbookStyles[0]?.id || null,
  );
  const [useSavedFormula, setUseSavedFormula] = useState(Boolean(selectedPet.preferredStyleSummary));
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [groomerName, setGroomerName] = useState(GROOMER_OPTIONS[0].name);
  const [payWithComboStamp, setPayWithComboStamp] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  const currentBranch = BRANCH_OPTIONS.find((b) => b.id === branchId) || BRANCH_OPTIONS[0];
  const currentService = spaServices.find((s) => s.id === serviceId) || spaServices[0];
  const quote = computeSpaQuoteForPet({
    species: selectedPet.species,
    weightKg: selectedPet.weightKg,
    coatLength: selectedPet.coatLength,
    service: currentService,
  });

  const discountVnd = selectedSlot.isHappyHour
    ? Math.round((quote.quotedPriceVnd * 15) / 100 / 1000) * 1000
    : 0;
  const finalPriceVnd = payWithComboStamp ? 0 : quote.quotedPriceVnd - discountVnd;
  const matchingStyles = lookbookStyles.filter((st) => st.species === selectedPet.species);

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <BoneAndPawConfetti triggerKey={confettiKey} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Qiaomu Editorial Header + Dynamic Price Pill */}
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>SPA &amp; GROOMING BOUTIQUE</Text>
            <Text style={styles.pageTitle}>Đặt lịch chăm sóc</Text>
            <Text style={styles.pageSub}>
              Tự tính theo cân nặng của {selectedPet.name} ({selectedPet.weightKg} kg)
            </Text>
          </View>
          <Image
            source={require('../../../assets/pet-spa-bath-3d.png')}
            style={styles.miniBathThumb}
            contentFit="cover"
          />
        </View>

        {/* Animate UI Sliding Pill Stepper */}
        <AnimatedSegmentedTabs
          options={[
            { key: 'step1', label: '1. Gói tắm' },
            { key: 'step2', label: '2. Mẫu & Giờ' },
            { key: 'step3', label: '3. Xác nhận' },
          ]}
          value={wizardStep}
          onChange={setWizardStep}
        />

        {/* BƯỚC 1: CHỌN BÉ, CƠ SỞ & GÓI SPA */}
        {wizardStep === 'step1' && (
          <StaggerReveal index={0} style={styles.stepSection}>
            <PetBubbleSwitcher pets={pets} selectedPetId={selectedPet.id} onSelect={selectPet} />

            <Text style={styles.sectionLabel}>Cơ sở phục vụ</Text>
            <View style={styles.listGap}>
              {BRANCH_OPTIONS.map((b) => {
                const active = b.id === branchId;
                return (
                  <TactilePressable
                    key={b.id}
                    haptic="selection"
                    onPress={() => setBranchId(b.id)}
                  >
                    <View style={[styles.branchCard, active ? styles.cardSelected : null]}>
                      <Text style={styles.branchTitle}>{b.name}</Text>
                      <Text style={styles.branchAddr} numberOfLines={1}>
                        {b.address}
                      </Text>
                    </View>
                  </TactilePressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Chọn gói chăm sóc thảo dược</Text>
            <View style={styles.listGap}>
              {spaServices.map((srv) => {
                const active = srv.id === serviceId;
                const q = computeSpaQuoteForPet({
                  species: selectedPet.species,
                  weightKg: selectedPet.weightKg,
                  coatLength: selectedPet.coatLength,
                  service: srv,
                });
                return (
                  <TactilePressable
                    key={srv.id}
                    haptic="selection"
                    scaleTo={0.98}
                    onPress={() => setServiceId(srv.id)}
                  >
                    <View style={[styles.serviceCard, active ? styles.cardSelected : null]}>
                      <View style={styles.serviceIconCircle}>
                        <PetVectorIcon
                          name="bath-tub"
                          size={22}
                          color="#1E7B70"
                          secondaryColor="#5EC2B7"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.serviceName}>{srv.name}</Text>
                        <Text style={styles.serviceMeta}>
                          {q.matchedBracketLabel} • Khoảng {q.estimatedDurationMin} phút
                        </Text>
                      </View>
                      <Text style={styles.servicePrice}>
                        {q.quotedPriceVnd.toLocaleString('vi-VN')}đ
                      </Text>
                    </View>
                  </TactilePressable>
                );
              })}
            </View>

            <TactilePressable
              haptic="medium"
              onPress={() => setWizardStep('step2')}
              style={styles.primaryNextBtn}
            >
              <Text style={styles.primaryNextText}>Chọn mẫu lông &amp; khung giờ →</Text>
            </TactilePressable>
          </StaggerReveal>
        )}

        {/* BƯỚC 2: MẪU LÔNG LOOKBOOK, KHUNG GIỜ HAPPY HOUR & CHUYÊN VIÊN */}
        {wizardStep === 'step2' && (
          <StaggerReveal index={0} style={styles.stepSection}>
            {selectedPet.preferredStyleSummary && (
              <Pressable
                onPress={() => {
                  void Haptics.selectionAsync();
                  setUseSavedFormula((v) => !v);
                }}
                style={[styles.formulaBanner, useSavedFormula ? styles.formulaBannerActive : null]}
              >
                <PetVectorIcon name="spa-scissors" size={20} color="#6D48C7" secondaryColor="#B892FF" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.formulaTitle}>Dùng công thức cắt quen thuộc của bé</Text>
                  <Text style={styles.formulaDesc}>{selectedPet.preferredStyleSummary}</Text>
                </View>
                <View style={[styles.radioCircle, useSavedFormula ? styles.radioActive : null]} />
              </Pressable>
            )}

            {!useSavedFormula && matchingStyles.length > 0 && (
              <>
                <Text style={styles.sectionLabel}>Mẫu lông Lookbook Hàn Quốc</Text>
                <View style={styles.branchRow}>
                  {matchingStyles.map((st) => {
                    const active = st.id === selectedStyleId;
                    return (
                      <Pressable
                        key={st.id}
                        onPress={() => setSelectedStyleId(st.id)}
                        style={[styles.branchCard, active ? styles.cardSelected : null]}
                      >
                        <Text style={styles.branchTitle}>{st.name}</Text>
                        <Text style={styles.branchAddr} numberOfLines={2}>
                          {st.description}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            <Text style={styles.sectionLabel}>Khung giờ trống hôm nay</Text>
            <View style={styles.slotsGrid}>
              {TIME_SLOTS.map((slot) => {
                const active = slot.label === selectedSlot.label;
                return (
                  <TactilePressable
                    key={slot.label}
                    haptic="selection"
                    onPress={() => setSelectedSlot(slot)}
                    style={{ width: '31%' }}
                  >
                    <View style={[styles.slotChip, active ? styles.slotChipActive : null]}>
                      <Text style={[styles.slotTime, active ? styles.slotTimeActive : null]}>
                        {slot.label}
                      </Text>
                      {slot.isHappyHour && (
                        <Text style={styles.happyTag}>-15% Giờ vàng</Text>
                      )}
                    </View>
                  </TactilePressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Chuyên viên phụ trách</Text>
            <View style={styles.listGap}>
              {GROOMER_OPTIONS.map((g) => {
                const active = g.name === groomerName;
                return (
                  <Pressable
                    key={g.name}
                    onPress={() => setGroomerName(g.name)}
                    style={[styles.serviceCard, active ? styles.cardSelected : null]}
                  >
                    <View style={[styles.serviceIconCircle, { backgroundColor: '#FFF1EB' }]}>
                      <PetVectorIcon name="star-medal" size={20} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.serviceName}>{g.name}</Text>
                      <Text style={styles.serviceMeta}>{g.badge}</Text>
                    </View>
                    <View style={styles.ratingPill}>
                      <PetVectorIcon name="star-medal" size={13} />
                      <Text style={styles.ratingBadge}>{g.rating}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.wizardNavRow}>
              <TactilePressable onPress={() => setWizardStep('step1')} style={styles.backStepBtn}>
                <Text style={styles.backStepText}>← Gói tắm</Text>
              </TactilePressable>
              <TactilePressable
                haptic="medium"
                onPress={() => setWizardStep('step3')}
                style={[styles.primaryNextBtn, { flex: 1 }]}
              >
                <Text style={styles.primaryNextText}>Xem tóm tắt báo giá →</Text>
              </TactilePressable>
            </View>
          </StaggerReveal>
        )}

        {/* BƯỚC 3: TÓM TẮT MINH BẠCH & XÁC NHẬN */}
        {wizardStep === 'step3' && (
          <StaggerReveal index={0} style={styles.stepSection}>
            <View style={styles.receiptCard}>
              <Text style={styles.receiptHeader}>Phiếu Xác Nhận Lịch Hẹn</Text>

              <View style={styles.receiptLine}>
                <Text style={styles.receiptKey}>Thú cưng</Text>
                <Text style={styles.receiptVal}>
                  {selectedPet.name} ({selectedPet.breed} • {selectedPet.weightKg} kg)
                </Text>
              </View>
              <View style={styles.receiptLine}>
                <Text style={styles.receiptKey}>Cơ sở</Text>
                <Text style={styles.receiptVal}>{currentBranch.name}</Text>
              </View>
              <View style={styles.receiptLine}>
                <Text style={styles.receiptKey}>Khung giờ</Text>
                <Text style={styles.receiptVal}>
                  Hôm nay • {selectedSlot.label} ({quote.estimatedDurationMin} phút)
                </Text>
              </View>
              <View style={styles.receiptLine}>
                <Text style={styles.receiptKey}>Gói dịch vụ</Text>
                <Text style={styles.receiptVal}>{currentService.name}</Text>
              </View>
              <View style={styles.receiptLine}>
                <Text style={styles.receiptKey}>Chuyên viên</Text>
                <Text style={styles.receiptVal}>{groomerName}</Text>
              </View>

              <View style={styles.receiptDivider} />

              {familyComboPass.remainingSessions > 0 && (
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setPayWithComboStamp((v) => !v);
                  }}
                  style={[
                    styles.comboToggleBox,
                    payWithComboStamp ? styles.comboToggleActive : null,
                  ]}
                >
                  <PetVectorIcon name="royal-crown" size={19} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.comboToggleTitle}>
                      Trừ 1 lượt Sổ Tắm Gia Đình (Còn {familyComboPass.remainingSessions} lượt)
                    </Text>
                    <Text style={styles.comboToggleSub}>Không cần thanh toán tại quầy</Text>
                  </View>
                  <View style={[styles.radioCircle, payWithComboStamp ? styles.radioActive : null]} />
                </Pressable>
              )}

              {!payWithComboStamp && discountVnd > 0 && (
                <View style={styles.receiptLine}>
                  <Text style={styles.receiptKey}>Ưu đãi Happy Hour (-15%)</Text>
                  <Text style={[styles.receiptVal, { color: '#1E8275' }]}>
                    -{discountVnd.toLocaleString('vi-VN')}đ
                  </Text>
                </View>
              )}

              <View style={styles.receiptTotalRow}>
                <Text style={styles.totalLabel}>Tổng thanh toán</Text>
                {payWithComboStamp ? (
                  <Text style={styles.totalAmount}>0đ (1 Dấu Sổ Tắm)</Text>
                ) : (
                  <AnimatedCoinCounter
                    value={finalPriceVnd}
                    suffix="đ"
                    textStyle={styles.totalAmount}
                  />
                )}
              </View>
            </View>

            <View style={styles.wizardNavRow}>
              <TactilePressable onPress={() => setWizardStep('step2')} style={styles.backStepBtn}>
                <Text style={styles.backStepText}>← Đổi giờ</Text>
              </TactilePressable>
              <TactilePressable
                haptic="medium"
                onPress={async () => {
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  await bookNewSpaSession({
                    branchId,
                    branchName: currentBranch.name,
                    serviceId,
                    groomingStyleId: selectedStyleId,
                    useSavedFormula,
                    slotTimeLabel: selectedSlot.label,
                    isHappyHour: selectedSlot.isHappyHour,
                    groomerName,
                  });
                  setConfettiKey((k) => k + 1);
                  setTimeout(() => router.push('/(tabs)/spa-tracker'), 650);
                }}
                style={[styles.primaryNextBtn, { flex: 1 }]}
              >
                <Text style={styles.primaryNextText}>Hoàn tất đặt lịch Spa</Text>
              </TactilePressable>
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
    gap: 15,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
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
    fontSize: 24,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    letterSpacing: -0.4,
  },
  pageSub: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12.5,
    fontWeight: '600',
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: 1,
  },
  miniBathThumb: {
    width: 60,
    height: 60,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  stepSection: {
    gap: 13,
  },
  sectionLabel: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 14,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    marginTop: 2,
  },
  branchRow: {
    flexDirection: 'row',
    gap: 10,
  },
  branchCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#EFE4D8',
    gap: 3,
  },
  cardSelected: {
    borderColor: QIAOMU_TOKENS.palette.coralPrimary,
    backgroundColor: '#FFF6F3',
  },
  branchTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  branchAddr: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11.5,
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  listGap: {
    gap: 10,
  },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#EFE4D8',
  },
  serviceIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: '#E5F8F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceName: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  serviceMeta: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11.5,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: 2,
  },
  servicePrice: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 14.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFF7E0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 99,
  },
  ratingBadge: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 12,
    fontWeight: '900',
    color: '#C78A0E',
  },
  formulaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#E6DBFA',
  },
  formulaBannerActive: {
    backgroundColor: '#F6F1FF',
    borderColor: '#A982FF',
  },
  formulaTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  formulaDesc: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11.5,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#D4C3B4',
  },
  radioActive: {
    borderColor: QIAOMU_TOKENS.palette.coralPrimary,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  slotChip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#EFE4D8',
  },
  slotChipActive: {
    borderColor: QIAOMU_TOKENS.palette.coralPrimary,
    backgroundColor: '#FFF5F1',
  },
  slotTime: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 14.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  slotTimeActive: {
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  happyTag: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10,
    fontWeight: '800',
    color: '#C78A0E',
    marginTop: 2,
  },
  wizardNavRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  backStepBtn: {
    paddingHorizontal: 18,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F3EBE2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backStepText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 13.5,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  primaryNextBtn: {
    height: 50,
    borderRadius: 25,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    shadowColor: '#FF7E6B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  primaryNextText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '900',
  },
  receiptCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 20,
    gap: 11,
    borderWidth: 1,
    borderColor: '#EFE4D8',
    shadowColor: '#B88967',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 4,
  },
  receiptHeader: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 17,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    marginBottom: 4,
  },
  receiptLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  receiptKey: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12.5,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    fontWeight: '600',
  },
  receiptVal: {
    flex: 1,
    textAlign: 'right',
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12.5,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  receiptDivider: {
    height: 1,
    backgroundColor: '#F2E7DC',
    marginVertical: 4,
  },
  comboToggleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF9E8',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#FFE59E',
  },
  comboToggleActive: {
    borderColor: QIAOMU_TOKENS.palette.coralPrimary,
    backgroundColor: '#FFF3EE',
  },
  comboToggleTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12.5,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  comboToggleSub: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11,
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  receiptTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  totalLabel: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 14,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  totalAmount: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 20,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
});
