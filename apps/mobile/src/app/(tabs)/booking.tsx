import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { computeSpaQuoteForPet, PAWFECT_THEME } from '@pawfect/shared';
import { BoneAndPawConfetti } from '@/components/pawfect/BoneAndPawConfetti';
import { PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { PetBubbleSwitcher } from '@/components/pawfect/PetBubbleSwitcher';
import { usePawfectMobile } from '@/context/PawfectAppContext';

const BRANCH_OPTIONS = [
  {
    id: 'br-q1',
    name: 'Pawfect Flagship Quận 1',
    address: '128 Nguyễn Thị Minh Khai, Quận 1',
  },
  {
    id: 'br-td',
    name: 'Pawfect Thảo Điền Boutique',
    address: '45 Xuân Thủy, Thảo Điền',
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
  { name: 'Master Groomer Lê Ngọc Mai', rating: '4.98', badge: 'Chuyên Poodle & Mèo' },
  { name: 'Senior Stylist Minh Khôi', rating: '4.94', badge: 'Tỉa kéo tay Hàn Quốc' },
];

/**
 * Màn Hình Đặt Lịch Spa Chuẩn Wizard 3 Bước (Không còn cuộn form dài lê thê):
 * - Bước 1: Chọn Bé & Gói Tắm (Tự tính giá theo cân nặng & độ dài lông)
 * - Bước 2: Chọn Mẫu Lông & Khung Giờ (Tự áp dụng Happy Hour -15%)
 * - Bước 3: Tóm Tắt Minh Bạch & Xác Nhận Đặt Lịch
 */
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

  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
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

  function goStep(step: 1 | 2 | 3) {
    void Haptics.selectionAsync();
    setWizardStep(step);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <BoneAndPawConfetti triggerKey={confettiKey} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Header thoáng gọn + Thanh bước 1 - 2 - 3 */}
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.pageTitle}>Đặt lịch Spa</Text>
            <Text style={styles.pageSub}>
              Báo giá tự động theo cân nặng của {selectedPet.name} ({selectedPet.weightKg} kg)
            </Text>
          </View>
          <Image
            source={require('../../../assets/pet-spa-bath-3d.png')}
            style={styles.miniBathThumb}
            contentFit="contain"
          />
        </View>

        {/* Stepper 3 bước tròn sạch sẽ */}
        <View style={styles.stepperBar}>
          {[
            { step: 1 as const, label: '1. Gói tắm' },
            { step: 2 as const, label: '2. Mẫu & Giờ' },
            { step: 3 as const, label: '3. Xác nhận' },
          ].map((item) => {
            const active = wizardStep === item.step;
            const passed = wizardStep > item.step;
            return (
              <Pressable
                key={item.step}
                onPress={() => goStep(item.step)}
                style={[
                  styles.stepPill,
                  active ? styles.stepPillActive : passed ? styles.stepPillPassed : null,
                ]}
              >
                <Text
                  style={[
                    styles.stepPillText,
                    active ? styles.stepPillTextActive : passed ? styles.stepPillTextPassed : null,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* BƯỚC 1: CHỌN BÉ, CƠ SỞ & GÓI SPA */}
        {wizardStep === 1 && (
          <View style={styles.stepSection}>
            <PetBubbleSwitcher pets={pets} selectedPetId={selectedPet.id} onSelect={selectPet} />

            <Text style={styles.sectionLabel}>Cơ sở phục vụ</Text>
            <View style={styles.branchRow}>
              {BRANCH_OPTIONS.map((b) => {
                const active = b.id === branchId;
                return (
                  <Pressable
                    key={b.id}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setBranchId(b.id);
                    }}
                    style={[styles.branchCard, active ? styles.cardSelected : null]}
                  >
                    <Text style={styles.branchTitle}>{b.name}</Text>
                    <Text style={styles.branchAddr} numberOfLines={1}>
                      {b.address}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Chọn gói chăm sóc</Text>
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
                  <Pressable
                    key={srv.id}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setServiceId(srv.id);
                    }}
                    style={[styles.serviceCard, active ? styles.cardSelected : null]}
                  >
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
                  </Pressable>
                );
              })}
            </View>

            <Pressable onPress={() => goStep(2)} style={styles.primaryNextBtn}>
              <Text style={styles.primaryNextText}>Tiếp tục chọn mẫu lông &amp; giờ →</Text>
            </Pressable>
          </View>
        )}

        {/* BƯỚC 2: MẪU LÔNG LOOKBOOK, KHUNG GIỜ HAPPY HOUR & CHUYÊN VIÊN */}
        {wizardStep === 2 && (
          <View style={styles.stepSection}>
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
                <Text style={styles.sectionLabel}>Mẫu lông Lookbook</Text>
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
                  <Pressable
                    key={slot.label}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setSelectedSlot(slot);
                    }}
                    style={[styles.slotChip, active ? styles.slotChipActive : null]}
                  >
                    <Text style={[styles.slotTime, active ? styles.slotTimeActive : null]}>
                      {slot.label}
                    </Text>
                    {slot.isHappyHour && (
                      <Text style={styles.happyTag}>-15% Giờ vàng</Text>
                    )}
                  </Pressable>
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
                    <Text style={styles.ratingBadge}>★ {g.rating}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.wizardNavRow}>
              <Pressable onPress={() => goStep(1)} style={styles.backStepBtn}>
                <Text style={styles.backStepText}>← Quay lại</Text>
              </Pressable>
              <Pressable onPress={() => goStep(3)} style={[styles.primaryNextBtn, { flex: 1 }]}>
                <Text style={styles.primaryNextText}>Xem tóm tắt báo giá →</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* BƯỚC 3: TÓM TẮT THANH TOÁN / TRỪ LƯỢT SỔ TẮM COMBO */}
        {wizardStep === 3 && (
          <View style={styles.stepSection}>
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

              {/* Tùy chọn dùng 1 dấu chân trong Sổ tắm điện tử của gia đình */}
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
                    <Text style={styles.comboToggleSub}>Không cần thanh toán tiền mặt tại quầy</Text>
                  </View>
                  <View style={[styles.radioCircle, payWithComboStamp ? styles.radioActive : null]} />
                </Pressable>
              )}

              {!payWithComboStamp && discountVnd > 0 && (
                <View style={styles.receiptLine}>
                  <Text style={styles.receiptKey}>Ưu đãi Happy Hour (-15%)</Text>
                  <Text style={[styles.receiptVal, { color: '#238C80' }]}>
                    -{discountVnd.toLocaleString('vi-VN')}đ
                  </Text>
                </View>
              )}

              <View style={styles.receiptTotalRow}>
                <Text style={styles.totalLabel}>Tổng thanh toán</Text>
                <Text style={styles.totalAmount}>
                  {payWithComboStamp
                    ? '0đ (1 Dấu Sổ Tắm)'
                    : `${finalPriceVnd.toLocaleString('vi-VN')}đ`}
                </Text>
              </View>
            </View>

            <View style={styles.wizardNavRow}>
              <Pressable onPress={() => goStep(2)} style={styles.backStepBtn}>
                <Text style={styles.backStepText}>← Đổi giờ</Text>
              </Pressable>
              <Pressable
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
                  setTimeout(() => router.push('/(tabs)/spa-tracker'), 700);
                }}
                style={[styles.primaryNextBtn, { flex: 1 }]}
              >
                <Text style={styles.primaryNextText}>Hoàn tất đặt lịch Spa</Text>
              </Pressable>
            </View>
          </View>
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
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 116,
    gap: 16,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    letterSpacing: -0.4,
  },
  pageSub: {
    fontSize: 12.5,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
    marginTop: 2,
  },
  miniBathThumb: {
    width: 56,
    height: 56,
    borderRadius: 20,
  },
  stepperBar: {
    flexDirection: 'row',
    backgroundColor: '#F6EFE6',
    borderRadius: 20,
    padding: 4,
    gap: 4,
  },
  stepPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 16,
    alignItems: 'center',
  },
  stepPillActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#C5957B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  stepPillPassed: {
    backgroundColor: '#EAF8F5',
  },
  stepPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textLatte,
  },
  stepPillTextActive: {
    color: PAWFECT_THEME.colors.textCocoa,
    fontWeight: '900',
  },
  stepPillTextPassed: {
    color: '#238C80',
    fontWeight: '800',
  },
  stepSection: {
    gap: 13,
  },
  sectionLabel: {
    fontSize: 13.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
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
    borderColor: '#F2E7DC',
    gap: 3,
  },
  cardSelected: {
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
    backgroundColor: '#FFF7F4',
  },
  branchTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  branchAddr: {
    fontSize: 11.5,
    color: PAWFECT_THEME.colors.textLatte,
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
    borderColor: '#F2E7DC',
  },
  serviceIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: '#E6F8F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  serviceMeta: {
    fontSize: 11.5,
    color: PAWFECT_THEME.colors.textLatte,
    marginTop: 2,
  },
  servicePrice: {
    fontSize: 14,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  ratingBadge: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#D69412',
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
    fontSize: 13,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  formulaDesc: {
    fontSize: 11.5,
    color: PAWFECT_THEME.colors.textLatte,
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
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  slotChip: {
    width: '31%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#F2E7DC',
  },
  slotChipActive: {
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
    backgroundColor: '#FFF5F1',
  },
  slotTime: {
    fontSize: 14.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  slotTimeActive: {
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  happyTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#C78A0E',
    marginTop: 2,
  },
  wizardNavRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  backStepBtn: {
    paddingHorizontal: 18,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F4ECE2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backStepText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  primaryNextBtn: {
    height: 50,
    borderRadius: 25,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    shadowColor: '#FF8A7A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  primaryNextText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  receiptCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 20,
    gap: 11,
    shadowColor: '#C5957B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 4,
  },
  receiptHeader: {
    fontSize: 16,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    marginBottom: 4,
  },
  receiptLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  receiptKey: {
    fontSize: 12.5,
    color: PAWFECT_THEME.colors.textLatte,
    fontWeight: '600',
  },
  receiptVal: {
    flex: 1,
    textAlign: 'right',
    fontSize: 12.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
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
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
    backgroundColor: '#FFF3EE',
  },
  comboToggleTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  comboToggleSub: {
    fontSize: 11,
    color: PAWFECT_THEME.colors.textLatte,
  },
  receiptTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  totalAmount: {
    fontSize: 19,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
});
