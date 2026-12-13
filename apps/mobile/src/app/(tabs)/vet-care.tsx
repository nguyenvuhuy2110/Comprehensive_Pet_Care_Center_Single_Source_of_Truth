import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import {
  computeLifecycleCarePlan,
  evaluateSymptomTriageScore,
  FIRST_AID_GUIDES_60S,
  PAWFECT_THEME,
  PetSpecies,
  TriageTrafficLight,
} from '@pawfect/shared';
import {
  AnimatedSegmentedTabs,
  QIAOMU_TOKENS,
  StaggerReveal,
  TactilePressable,
} from '@/components/pawfect/AnimateUiPrimitives';
import { BoneAndPawConfetti } from '@/components/pawfect/BoneAndPawConfetti';
import { PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { PillPraiseBanner } from '@/components/pawfect/PillPraiseBanner';
import { SosRadarPulseButton } from '@/components/pawfect/SosRadarPulseButton';
import { usePawfectMobile } from '@/context/PawfectAppContext';

type VetSubTab = 'triage_sos' | 'meds_vaccine' | 'pet_hotel';

export default function VetCareAndHotelTab() {
  const {
    selectedPet,
    triageFlows,
    activeMedicalRecord,
    activeHotelSession,
    vaccinationsList,
    triggerEmergencySos,
    tickFamilyMedicationDose,
    replyThreeDayFollowUp,
    sendRemoteHotelTreat,
  } = usePawfectMobile();

  const [subTab, setSubTab] = useState<VetSubTab>('triage_sos');

  const [selectedFlowIdx, setSelectedFlowIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState<Record<string, number>>({});
  const [sosConfirmedMsg, setSosConfirmedMsg] = useState<string | null>(null);
  const [expandedFirstAidId, setExpandedFirstAidId] = useState<string>('choking');

  const [praiseMsg, setPraiseMsg] = useState<string | null>(null);
  const [praiseCount, setPraiseCount] = useState(0);
  const [followUpText, setFollowUpText] = useState('');

  const [confettiKey, setConfettiKey] = useState(0);
  const [hotelToast, setHotelToast] = useState<string | null>(null);

  const currentFlow = triageFlows[selectedFlowIdx] || triageFlows[0];
  const answeredScores = Object.values(answersMap);
  const triageResult =
    answeredScores.length > 0
      ? evaluateSymptomTriageScore({
          selectedScores: answeredScores,
          flow: currentFlow,
        })
      : null;

  const lifecyclePlan = computeLifecycleCarePlan({
    species: selectedPet.species,
    birthDateIso: selectedPet.birthDate,
    isNeutered: selectedPet.isNeutered,
    lastVaccineDateIso: vaccinationsList[0]?.administeredAt,
  });

  const pendingDoseCount = activeMedicalRecord.todayDoseSchedule.filter(
    (d) => !d.isCompleted,
  ).length;

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <BoneAndPawConfetti triggerKey={confettiKey} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Qiaomu Editorial Header (Zero raw emojis) */}
        <View style={styles.headerRow}>
          <View style={styles.headerIconBubble}>
            <PetVectorIcon
              name="vet-stethoscope"
              size={24}
              color={QIAOMU_TOKENS.palette.inkPrimary}
              secondaryColor={QIAOMU_TOKENS.palette.mintAccent}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>PHÒNG KHÁM &amp; KHÁCH SẠN 24/7</Text>
            <Text style={styles.pageTitle}>Y Tế, SOS &amp; Lưu Trú</Text>
          </View>
        </View>

        {/* Animate UI Sliding Pill Tabs */}
        <AnimatedSegmentedTabs
          options={[
            { key: 'triage_sos', label: '30s & SOS' },
            { key: 'meds_vaccine', label: 'Đơn Thuốc', badge: pendingDoseCount },
            { key: 'pet_hotel', label: 'Khách Sạn' },
          ]}
          value={subTab}
          onChange={setSubTab}
        />

        {/* PHÂN MỤC 1: TRẮC NGHIỆM 30S ĐỌC VỊ TRIỆU CHỨNG + SOS SÓNG RADAR + SƠ CỨU 60S */}
        {subTab === 'triage_sos' && (
          <StaggerReveal index={0} style={styles.sectionStack}>
            <SosRadarPulseButton
              petName={selectedPet.name}
              onTriggerSos={async () => {
                const msg = await triggerEmergencySos(
                  'Cấp cứu khẩn cấp từ App',
                  `Khách bấm SOS khẩn cấp cho bé ${selectedPet.name} (${selectedPet.breed})`,
                );
                setSosConfirmedMsg(msg);
              }}
            />

            {sosConfirmedMsg && (
              <View style={styles.sosFeedbackBox}>
                <Text style={styles.sosFeedbackText}>{sosConfirmedMsg}</Text>
              </View>
            )}

            <View style={styles.cleanCard}>
              <View style={styles.cardHeaderInline}>
                <PetVectorIcon
                  name="sos-shield"
                  size={20}
                  color={QIAOMU_TOKENS.palette.inkPrimary}
                  secondaryColor={QIAOMU_TOKENS.palette.coralPrimary}
                />
                <Text style={styles.cardTitle}>
                  Trắc Nghiệm 30s Đọc Vị Triệu Chứng Khẩn
                </Text>
              </View>

              <View style={styles.flowPickerRow}>
                {triageFlows.map((f, idx) => {
                  const active = selectedFlowIdx === idx;
                  return (
                    <TactilePressable
                      key={f.code}
                      haptic="selection"
                      onPress={() => {
                        setSelectedFlowIdx(idx);
                        setAnswersMap({});
                      }}
                      style={{ flex: 1 }}
                    >
                      <View style={[styles.flowChip, active ? styles.flowChipActive : null]}>
                        <Text
                          style={[
                            styles.flowChipText,
                            active ? { color: PAWFECT_THEME.colors.primaryPeachHover } : null,
                          ]}
                        >
                          {f.symptomCategory}
                        </Text>
                      </View>
                    </TactilePressable>
                  );
                })}
              </View>

              {currentFlow.questions.map((q) => (
                <View key={q.id} style={styles.questionBlock}>
                  <Text style={styles.questionText}>{q.question}</Text>
                  {q.options.map((opt, optIdx) => {
                    const chosen = answersMap[q.id] === opt.score;
                    return (
                      <Pressable
                        key={optIdx}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setAnswersMap((prev) => ({ ...prev, [q.id]: opt.score }));
                        }}
                        style={[styles.optionRow, chosen ? styles.optionRowChosen : null]}
                      >
                        <View style={[styles.radioDot, chosen ? styles.radioDotChosen : null]} />
                        <Text style={styles.optionText}>{opt.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}

              {triageResult && (
                <View
                  style={[
                    styles.trafficLightBox,
                    triageResult.trafficLight === TriageTrafficLight.RED_SOS
                      ? styles.trafficRed
                      : triageResult.trafficLight === TriageTrafficLight.YELLOW
                        ? styles.trafficYellow
                        : styles.trafficGreen,
                  ]}
                >
                  <Text style={styles.trafficHeadline}>{triageResult.headlineVi}</Text>
                  <Text style={styles.trafficAdvice}>{triageResult.adviceVi}</Text>
                </View>
              )}
            </View>

            {/* Cẩm Nang Sơ Cứu 60 Giây Collapsible */}
            <View style={styles.cleanCard}>
              <View style={styles.cardHeaderInline}>
                <PetVectorIcon
                  name="vaccine-hero"
                  size={20}
                  color={QIAOMU_TOKENS.palette.inkPrimary}
                  secondaryColor={QIAOMU_TOKENS.palette.mintAccent}
                />
                <Text style={styles.cardTitle}>
                  Cẩm Nang Sơ Cứu 60 Giây (Sẵn Sàng Khi Mất Mạng)
                </Text>
              </View>

              {FIRST_AID_GUIDES_60S.map((guide) => {
                const open = expandedFirstAidId === guide.id;
                return (
                  <Pressable
                    key={guide.id}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setExpandedFirstAidId(open ? '' : guide.id);
                    }}
                    style={[styles.firstAidItem, open ? styles.firstAidItemOpen : null]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={styles.firstAidTitle}>{guide.titleVi}</Text>
                      <Text style={styles.chevronIndicator}>{open ? 'Thu gọn' : 'Mở xem'}</Text>
                    </View>
                    {open && (
                      <View style={{ marginTop: 10, gap: 6 }}>
                        <Text style={styles.dangerLine}>Nhận biết: {guide.dangerNoteVi}</Text>
                        {guide.steps60sVi.map((st, idx) => (
                          <Text key={idx} style={styles.stepLine}>
                            {idx + 1}. {st}
                          </Text>
                        ))}
                        <View style={styles.neverDoBox}>
                          <Text style={styles.neverDoLine}>Tuyệt đối tránh: {guide.neverDoVi}</Text>
                        </View>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </StaggerReveal>
        )}

        {/* PHÂN MỤC 2: ĐƠN THUỐC ĐỒNG BỘ GIA ĐÌNH & SỔ TIÊM CHỦNG */}
        {subTab === 'meds_vaccine' && (
          <StaggerReveal index={0} style={styles.sectionStack}>
            <View style={styles.cleanCard}>
              <View style={styles.cardHeaderInline}>
                <PetVectorIcon
                  name="vaccine-hero"
                  size={20}
                  color={QIAOMU_TOKENS.palette.inkPrimary}
                  secondaryColor={QIAOMU_TOKENS.palette.coralPrimary}
                />
                <Text style={styles.cardTitle}>
                  Đơn Thuốc Hôm Nay (Đồng Bộ Ba Mẹ Cùng Chăm)
                </Text>
              </View>
              <Text style={styles.subInfo}>
                Chẩn đoán: {activeMedicalRecord.diagnosis} • {activeMedicalRecord.vetName}
              </Text>

              {activeMedicalRecord.todayDoseSchedule.map((dose, idx) => (
                <View key={idx} style={styles.doseCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.doseTime}>
                      Cữ {dose.scheduledTime} • {dose.medicineName}
                    </Text>
                    <Text style={styles.doseInstruction}>{dose.dosageInstruction}</Text>
                    {dose.isCompleted && (
                      <Text style={styles.familyCompletedBadge}>
                        ✓ {dose.completedByName} đã cho uống (Khóa chống uống trùng!)
                      </Text>
                    )}
                  </View>

                  <TactilePressable
                    scaleTo={0.93}
                    haptic="medium"
                    onPress={async () => {
                      const res = await tickFamilyMedicationDose(dose.scheduledTime);
                      setPraiseMsg(res.message);
                      if (!res.alreadyTaken) {
                        setPraiseCount((c) => c + 1);
                      }
                    }}
                  >
                    <View
                      style={[
                        styles.tickPillBtn,
                        dose.isCompleted ? styles.tickPillDone : null,
                      ]}
                    >
                      <Text style={styles.tickPillText}>
                        {dose.isCompleted ? 'Đã uống' : 'Tick uống'}
                      </Text>
                    </View>
                  </TactilePressable>
                </View>
              ))}

              <PillPraiseBanner
                petName={selectedPet.name}
                species={selectedPet.species}
                message={praiseMsg}
                triggerCount={praiseCount}
              />
            </View>

            {activeMedicalRecord.followUpCheck && (
              <View style={[styles.cleanCard, { backgroundColor: '#FFF6EE' }]}>
                <Text style={styles.cardTitle}>Phản Hồi Tiến Triển Sau 3 Ngày Khám</Text>
                <Text style={styles.subInfo}>
                  {activeMedicalRecord.followUpCheck.promptQuestion}
                </Text>

                {activeMedicalRecord.followUpCheck.ownerReplyNote ? (
                  <Text style={styles.familyCompletedBadge}>
                    ✓ Đã gửi cho Bác sĩ: &ldquo;
                    {activeMedicalRecord.followUpCheck.ownerReplyNote}&rdquo;
                  </Text>
                ) : (
                  <View style={{ marginTop: 10, gap: 9 }}>
                    <TextInput
                      value={followUpText}
                      onChangeText={setFollowUpText}
                      placeholder="Nhập tình trạng da/ăn uống của bé để Bác sĩ xem..."
                      placeholderTextColor="#B29B8A"
                      style={styles.input}
                    />
                    <TactilePressable
                      haptic="medium"
                      onPress={async () => {
                        if (!followUpText.trim()) return;
                        await replyThreeDayFollowUp(followUpText.trim());
                        setFollowUpText('');
                      }}
                      style={styles.mintActionBtn}
                    >
                      <Text style={styles.mintActionText}>Gửi phản hồi trực tiếp cho Bác sĩ</Text>
                    </TactilePressable>
                  </View>
                )}
              </View>
            )}

            <View style={styles.cleanCard}>
              <Text style={styles.cardTitle}>
                Phác Đồ Tiêm Chủng &amp; Tầm Soát Theo Độ Tuổi
              </Text>
              {lifecyclePlan.map((rec, i) => (
                <View key={i} style={styles.lifecycleItem}>
                  <View style={styles.lifecycleIconCircle}>
                    <PetVectorIcon
                      name="vaccine-hero"
                      size={18}
                      color="#1E7B70"
                      secondaryColor="#5EC2B7"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.doseTime}>{rec.titleVi}</Text>
                    <Text style={styles.doseInstruction}>{rec.reasonVi}</Text>
                  </View>
                </View>
              ))}
            </View>
          </StaggerReveal>
        )}

        {/* PHÂN MỤC 3: NHẬT KÝ LƯU CHUỒNG PET HOTEL STORY & THƯỞNG SÚP TỪ XA */}
        {subTab === 'pet_hotel' && (
          <StaggerReveal index={0} style={styles.sectionStack}>
            <View style={[styles.cleanCard, { backgroundColor: '#FFF7EE' }]}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.eyebrow}>CAMERA &amp; NHẬT KÝ PHÒNG VIP</Text>
                  <Text style={styles.cardTitle}>
                    Phòng {activeHotelSession.cageCode} • Bé {activeHotelSession.petName}
                  </Text>
                </View>
                <View style={styles.liveRoomPill}>
                  <Text style={styles.liveRoomText}>● 26°C Lọc khí</Text>
                </View>
              </View>
              <Text style={styles.subInfo}>{activeHotelSession.branchName}</Text>

              {activeHotelSession.diaries.map((d) => (
                <View key={d.id} style={styles.storyCard}>
                  <View style={styles.videoPreviewBox}>
                    <Image
                      source={
                        selectedPet.species === PetSpecies.CAT
                          ? require('../../../assets/bo-pixar-happy.png')
                          : require('../../../assets/mochi-pixar-happy.png')
                      }
                      style={styles.hotelPreviewArt}
                      contentFit="cover"
                    />
                    <View style={styles.videoOverlayPill}>
                      <Text style={styles.videoTag}>▶ Story 10s tại phòng lưu trú hôm nay</Text>
                    </View>
                  </View>

                  <View style={styles.diaryMetaRow}>
                    <PetVectorIcon name="pet-bowl" size={16} />
                    <Text style={styles.storyLine}>Ăn uống: {d.appetiteStatus}</Text>
                  </View>
                  <View style={styles.diaryMetaRow}>
                    <PetVectorIcon name="sponge-foam" size={16} />
                    <Text style={styles.storyLine}>Vệ sinh: {d.pottyStatus}</Text>
                  </View>
                  <View style={styles.diaryMetaRow}>
                    <PetVectorIcon name="star-medal" size={16} />
                    <Text style={styles.storyLine}>Tâm trạng: {d.moodStatus}</Text>
                  </View>
                  {d.staffCaption && (
                    <Text style={styles.storyQuote}>&ldquo;{d.staffCaption}&rdquo;</Text>
                  )}
                </View>
              ))}

              <TactilePressable
                haptic="medium"
                onPress={async () => {
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                  const msg = await sendRemoteHotelTreat(
                    '1 Thanh Súp Thưởng Cá Hồi & Sò Điệp',
                    15000,
                  );
                  setConfettiKey((k) => k + 1);
                  setHotelToast(msg);
                }}
                style={styles.coralPrimaryBtn}
              >
                <PetVectorIcon name="treat-salmon" size={18} color="#FFFFFF" secondaryColor="#FFE0D6" />
                <Text style={styles.coralPrimaryBtnText}>
                  Thưởng Nóng 1 Súp Cá Hồi Tại Phòng (+15.000đ)
                </Text>
              </TactilePressable>

              {hotelToast && (
                <Text style={[styles.familyCompletedBadge, { marginTop: 10 }]}>{hotelToast}</Text>
              )}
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
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconBubble: {
    width: 46,
    height: 46,
    borderRadius: 18,
    backgroundColor: '#E5F8F5',
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 23,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    letterSpacing: -0.4,
  },
  sectionStack: {
    gap: 14,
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
  cardHeaderInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  cardTitle: {
    flex: 1,
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 15.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  subInfo: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    lineHeight: 17,
  },
  sosFeedbackBox: {
    backgroundColor: '#E5F8F5',
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: '#9CE3D8',
  },
  sosFeedbackText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12.5,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    lineHeight: 18,
  },
  flowPickerRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 8,
  },
  flowChip: {
    backgroundColor: '#FAF3EB',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#EFE4D8',
    alignItems: 'center',
  },
  flowChipActive: {
    backgroundColor: '#FFF3EE',
    borderColor: QIAOMU_TOKENS.palette.coralPrimary,
  },
  flowChipText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  questionBlock: {
    marginTop: 10,
    gap: 6,
  },
  questionText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#FFFBF7',
    borderRadius: 15,
    padding: 11,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  optionRowChosen: {
    backgroundColor: '#FFF3EE',
    borderColor: QIAOMU_TOKENS.palette.coralPrimary,
  },
  radioDot: {
    width: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#CBB8A8',
  },
  radioDotChosen: {
    borderColor: QIAOMU_TOKENS.palette.coralPrimary,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
  },
  optionText: {
    flex: 1,
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 12.5,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  trafficLightBox: {
    marginTop: 12,
    borderRadius: 18,
    padding: 13,
    gap: 4,
  },
  trafficGreen: {
    backgroundColor: '#E5F8F5',
  },
  trafficYellow: {
    backgroundColor: '#FFF6DC',
  },
  trafficRed: {
    backgroundColor: '#FFE8EC',
  },
  trafficHeadline: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 14,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  trafficAdvice: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12,
    color: QIAOMU_TOKENS.palette.inkPrimary,
    lineHeight: 18,
  },
  firstAidItem: {
    backgroundColor: '#FFFBF7',
    borderRadius: 18,
    padding: 13,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  firstAidItemOpen: {
    backgroundColor: '#FFF6F2',
    borderColor: '#F3C7B8',
  },
  firstAidTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  chevronIndicator: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  dangerLine: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  stepLine: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12,
    color: QIAOMU_TOKENS.palette.inkPrimary,
    lineHeight: 18,
  },
  neverDoBox: {
    backgroundColor: '#FFE8EC',
    padding: 9,
    borderRadius: 12,
    marginTop: 2,
  },
  neverDoLine: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11.5,
    fontWeight: '800',
    color: '#D93B4E',
  },
  doseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFBF7',
    borderRadius: 18,
    padding: 13,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  doseTime: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  doseInstruction: {
    marginTop: 2,
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12,
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  familyCompletedBadge: {
    marginTop: 4,
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11.5,
    fontWeight: '800',
    color: '#1E7B70',
  },
  tickPillBtn: {
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 15,
  },
  tickPillDone: {
    backgroundColor: QIAOMU_TOKENS.palette.mintAccent,
  },
  tickPillText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '900',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EFE4D8',
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 13,
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  mintActionBtn: {
    height: 46,
    borderRadius: 23,
    backgroundColor: QIAOMU_TOKENS.palette.mintAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mintActionText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
  },
  lifecycleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#FFFBF7',
    borderRadius: 18,
    padding: 12,
    marginTop: 9,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  lifecycleIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: '#E5F8F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  liveRoomPill: {
    backgroundColor: '#E5F8F5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  liveRoomText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    color: '#1E7B70',
    fontSize: 11,
    fontWeight: '800',
  },
  storyCard: {
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 13,
    gap: 7,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  videoPreviewBox: {
    height: 158,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 4,
  },
  hotelPreviewArt: {
    flex: 1,
    width: 340,
    height: 158,
    alignSelf: 'center',
  },
  videoOverlayPill: {
    position: 'absolute',
    bottom: 9,
    left: 9,
    backgroundColor: 'rgba(46, 33, 24, 0.78)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 99,
  },
  videoTag: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  diaryMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  storyLine: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12.5,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  storyQuote: {
    marginTop: 2,
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12,
    fontStyle: 'italic',
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  coralPrimaryBtn: {
    marginTop: 12,
    height: 48,
    borderRadius: 24,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  coralPrimaryBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
  },
});
