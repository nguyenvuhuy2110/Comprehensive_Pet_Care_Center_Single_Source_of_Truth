import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { computeSpaQuoteForPet, PAWFECT_THEME } from '@pawfect/shared';
import { BoneAndPawConfetti } from '@/components/pawfect/BoneAndPawConfetti';
import { ChubbyCard } from '@/components/pawfect/ChubbyCard';
import { JellyPawButton } from '@/components/pawfect/JellyPawButton';
import { PetBubbleSwitcher } from '@/components/pawfect/PetBubbleSwitcher';
import { usePawfectMobile } from '@/context/PawfectAppContext';

const BRANCH_OPTIONS = [
  { id: 'br-q1', name: 'Pawfect Care Quận 1 — Flagship Spa' },
  { id: 'br-td', name: 'Pawfect Care Thảo Điền — Pet Boutique' },
];

const TIME_SLOTS = [
  { label: '09:30', isHappyHour: true },
  { label: '11:00', isHappyHour: true },
  { label: '13:30', isHappyHour: true },
  { label: '15:30', isHappyHour: false },
  { label: '17:30', isHappyHour: false },
];

const GROOMER_OPTIONS = [
  'Cô Lê Ngọc Mai (Master Groomer ★4.95)',
  'Anh Minh Khôi (Senior Stylist ★4.92)',
];

export default function SpaBookingTab() {
  const router = useRouter();
  const {
    pets,
    selectedPet,
    selectPet,
    spaServices,
    lookbookStyles,
    bookNewSpaSession,
  } = usePawfectMobile();

  const [branchId, setBranchId] = useState(BRANCH_OPTIONS[0].id);
  const [serviceId, setServiceId] = useState(spaServices[1].id);
  const [selectedStyleId, setSelectedStyleId] = useState<string | null>(lookbookStyles[0].id);
  const [useSavedFormula, setUseSavedFormula] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [groomerName, setGroomerName] = useState(GROOMER_OPTIONS[0]);
  const [confettiKey, setConfettiKey] = useState(0);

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
  const finalPriceVnd = quote.quotedPriceVnd - discountVnd;

  const matchingStyles = lookbookStyles.filter((st) => st.species === selectedPet.species);

  return (
    <SafeAreaView style={styles.safeArea}>
      <BoneAndPawConfetti triggerKey={confettiKey} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.pageTitle}>✂️ Đặt Lịch Spa Thông Minh</Text>
        <Text style={styles.subtitle}>
          Tự động tính đúng giá & thời gian làm theo cân nặng + độ dài lông thực tế của{' '}
          {selectedPet.name} ({selectedPet.weightKg}kg).
        </Text>

        {/* Bước 1: Chọn bé & Cơ sở */}
        <PetBubbleSwitcher pets={pets} selectedPetId={selectedPet.id} onSelect={selectPet} />

        <ChubbyCard>
          <Text style={styles.stepHeader}>1️⃣ Chọn Cơ Sở Gần Nhà</Text>
          <View style={styles.optionsCol}>
            {BRANCH_OPTIONS.map((b) => {
              const active = b.id === branchId;
              return (
                <Pressable
                  key={b.id}
                  onPress={() => setBranchId(b.id)}
                  style={[styles.choiceRow, active ? styles.choiceRowActive : undefined]}
                >
                  <Text style={styles.choiceTitle}>🏥 {b.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </ChubbyCard>

        {/* Bước 2: Gói dịch vụ & Báo giá tự động theo cân nặng */}
        <ChubbyCard>
          <Text style={styles.stepHeader}>2️⃣ Gói Spa & Báo Giá Minh Bạch Theo Cân Nặng</Text>
          <View style={styles.optionsCol}>
            {spaServices.map((srv) => {
              const active = srv.id === serviceId;
              const srvQuote = computeSpaQuoteForPet({
                species: selectedPet.species,
                weightKg: selectedPet.weightKg,
                coatLength: selectedPet.coatLength,
                service: srv,
              });

              return (
                <Pressable
                  key={srv.id}
                  onPress={() => setServiceId(srv.id)}
                  style={[styles.choiceRow, active ? styles.choiceRowActive : undefined]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={styles.choiceTitle}>
                      {srv.iconEmoji} {srv.name}
                    </Text>
                    <Text style={styles.priceBadge}>
                      {srvQuote.quotedPriceVnd.toLocaleString('vi-VN')}đ
                    </Text>
                  </View>
                  <Text style={styles.metaSmall}>
                    ⚖️ {srvQuote.matchedBracketLabel} • ⏱️ {srvQuote.estimatedDurationMin} phút
                    {srvQuote.coatAdjustmentNote ? ` • ${srvQuote.coatAdjustmentNote}` : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ChubbyCard>

        {/* Bước 3: Thư viện mẫu lông Lookbook hoặc Công thức quen thuộc của bé */}
        <ChubbyCard>
          <Text style={styles.stepHeader}>3️⃣ Chọn Kiểu Lông Lookbook Hoặc Công Thức Cũ</Text>

          {selectedPet.preferredStyleSummary && (
            <Pressable
              onPress={() => setUseSavedFormula(true)}
              style={[
                styles.savedFormulaCard,
                useSavedFormula ? styles.choiceRowActive : undefined,
              ]}
            >
              <Text style={styles.choiceTitle}>
                💖 Cắt đúng công thức quen thuộc lần trước của {selectedPet.name}
              </Text>
              <Text style={styles.metaSmall}>{selectedPet.preferredStyleSummary}</Text>
            </Pressable>
          )}

          <View style={[styles.optionsCol, { marginTop: 10 }]}>
            {matchingStyles.map((style) => {
              const active = !useSavedFormula && selectedStyleId === style.id;
              return (
                <Pressable
                  key={style.id}
                  onPress={() => {
                    setUseSavedFormula(false);
                    setSelectedStyleId(style.id);
                  }}
                  style={[styles.choiceRow, active ? styles.choiceRowActive : undefined]}
                >
                  <Text style={styles.choiceTitle}>🎀 Lookbook: {style.name}</Text>
                  <Text style={styles.metaSmall}>{style.bladeFormulaSummary}</Text>
                </Pressable>
              );
            })}
          </View>
        </ChubbyCard>

        {/* Bước 4: Chọn Groomer & Khung Giờ Vàng Happy Hour */}
        <ChubbyCard>
          <Text style={styles.stepHeader}>4️⃣ Chuyên Viên & Khung Giờ (Có Happy Hour -15%)</Text>
          <View style={styles.optionsCol}>
            {GROOMER_OPTIONS.map((g) => (
              <Pressable
                key={g}
                onPress={() => setGroomerName(g)}
                style={[styles.choiceRow, groomerName === g ? styles.choiceRowActive : undefined]}
              >
                <Text style={styles.choiceTitle}>👩‍🎨 {g}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.slotsWrap}>
            {TIME_SLOTS.map((slot) => {
              const active = selectedSlot.label === slot.label;
              return (
                <Pressable
                  key={slot.label}
                  onPress={() => setSelectedSlot(slot)}
                  style={[styles.slotChip, active ? styles.slotChipActive : undefined]}
                >
                  <Text style={[styles.slotTime, active ? styles.slotTimeActive : undefined]}>
                    ⏰ {slot.label}
                  </Text>
                  {slot.isHappyHour && <Text style={styles.happyTag}>⚡ -15%</Text>}
                </Pressable>
              );
            })}
          </View>

          <View style={styles.summaryBar}>
            <View>
              <Text style={styles.summaryLabel}>Tổng thanh toán dự kiến:</Text>
              <Text style={styles.summaryPrice}>{finalPriceVnd.toLocaleString('vi-VN')}đ</Text>
            </View>
            {discountVnd > 0 && (
              <Text style={styles.savedChip}>
                Đã tiết kiệm {discountVnd.toLocaleString('vi-VN')}đ Happy Hour!
              </Text>
            )}
          </View>

          <JellyPawButton
            emoji="🐾"
            label={`Xác Nhận Đặt Lịch Cho ${selectedPet.name}`}
            onPress={async () => {
              const branchObj =
                BRANCH_OPTIONS.find((b) => b.id === branchId) || BRANCH_OPTIONS[0];
              await bookNewSpaSession({
                branchId,
                branchName: branchObj.name,
                serviceId,
                groomingStyleId: useSavedFormula ? null : selectedStyleId,
                useSavedFormula,
                slotTimeLabel: selectedSlot.label,
                isHappyHour: selectedSlot.isHappyHour,
                groomerName,
              });
              setConfettiKey((k) => k + 1);
              setTimeout(() => {
                router.push('/(tabs)/spa-tracker');
              }, 850);
            }}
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
    paddingBottom: 112,
    gap: 14,
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  subtitle: {
    fontSize: 13,
    color: PAWFECT_THEME.colors.textLatte,
    lineHeight: 19,
  },
  stepHeader: {
    fontSize: 15,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
    marginBottom: 10,
  },
  optionsCol: {
    gap: 8,
  },
  choiceRow: {
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  choiceRowActive: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  savedFormulaCard: {
    backgroundColor: PAWFECT_THEME.colors.accentLavenderSoft,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.accentLavenderCollar,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  choiceTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  priceBadge: {
    fontSize: 13,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  metaSmall: {
    marginTop: 4,
    fontSize: 11.5,
    color: PAWFECT_THEME.colors.textLatte,
    lineHeight: 16,
  },
  slotsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  slotChip: {
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    alignItems: 'center',
  },
  slotChipActive: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  slotTime: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  slotTimeActive: {
    color: '#FFFFFF',
  },
  happyTag: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: '900',
    color: '#A16207',
    backgroundColor: PAWFECT_THEME.colors.accentButterSoft,
    paddingHorizontal: 5,
    borderRadius: 6,
  },
  summaryBar: {
    marginVertical: 14,
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 11,
    color: PAWFECT_THEME.colors.textLatte,
    fontWeight: '700',
  },
  summaryPrice: {
    fontSize: 19,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  savedChip: {
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.secondaryMintDark,
    maxWidth: 140,
    textAlign: 'right',
  },
});
