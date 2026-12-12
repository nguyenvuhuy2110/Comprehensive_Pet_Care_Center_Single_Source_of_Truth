import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  computeLifecycleCarePlan,
  evaluateSymptomTriageScore,
  FIRST_AID_GUIDES_60S,
  PAWFECT_THEME,
  TriageTrafficLight,
} from '@pawfect/shared';
import { BoneAndPawConfetti } from '@/components/pawfect/BoneAndPawConfetti';
import { ChubbyCard } from '@/components/pawfect/ChubbyCard';
import { JellyPawButton } from '@/components/pawfect/JellyPawButton';
import { PillPraiseBanner } from '@/components/pawfect/PillPraiseBanner';
import { SosRadarPulseButton } from '@/components/pawfect/SosRadarPulseButton';
import { usePawfectMobile } from '@/context/PawfectAppContext';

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

  const [subTab, setSubTab] = useState<'triage_sos' | 'meds_vaccine' | 'pet_hotel'>('triage_sos');

  // State Trắc nghiệm 30s & SOS
  const [selectedFlowIdx, setSelectedFlowIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState<Record<string, number>>({});
  const [sosConfirmedMsg, setSosConfirmedMsg] = useState<string | null>(null);
  const [expandedFirstAidId, setExpandedFirstAidId] = useState<string>('choking');

  // State Đơn thuốc gia đình & Hỏi thăm 3 ngày
  const [praiseMsg, setPraiseMsg] = useState<string | null>(null);
  const [praiseCount, setPraiseCount] = useState(0);
  const [followUpText, setFollowUpText] = useState('');

  // State Thưởng súp tại chuồng Pet Hotel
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <BoneAndPawConfetti triggerKey={confettiKey} />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.pageTitle}>🩺 Thú Y, Cấp Cứu SOS & Pet Hotel</Text>

        {/* Thanh 3 Phân Mục Y Tế & Lưu Trú */}
        <View style={styles.subTabsBar}>
          {[
            { key: 'triage_sos' as const, label: '🚦 30s & SOS' },
            { key: 'meds_vaccine' as const, label: '💊 Đơn Thuốc & Tiêm' },
            { key: 'pet_hotel' as const, label: '🏡 Lưu Chuồng' },
          ].map((tab) => {
            const active = subTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setSubTab(tab.key)}
                style={[styles.subTabPill, active ? styles.subTabPillActive : undefined]}
              >
                <Text style={[styles.subTabText, active ? styles.subTabTextActive : undefined]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* PHÂN MỤC 1: TRẮC NGHIỆM 30S ĐỌC VỊ TRIỆU CHỨNG + SOS SÓNG RADAR + SƠ CỨU 60S OFFLINE */}
        {subTab === 'triage_sos' && (
          <>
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

            {/* Trắc nghiệm 30 giây Đọc Vị Triệu Chứng Lúc Nửa Đêm */}
            <ChubbyCard>
              <Text style={styles.cardTitle}>
                🌙 Trắc Nghiệm 30s &quot;Đọc Vị Triệu Chứng Lúc Nửa Đêm&quot;
              </Text>
              <View style={styles.flowPickerRow}>
                {triageFlows.map((f, idx) => (
                  <Pressable
                    key={f.code}
                    onPress={() => {
                      setSelectedFlowIdx(idx);
                      setAnswersMap({});
                    }}
                    style={[
                      styles.flowChip,
                      selectedFlowIdx === idx ? styles.flowChipActive : undefined,
                    ]}
                  >
                    <Text style={styles.flowChipText}>
                      {f.iconEmoji} {f.symptomCategory}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {currentFlow.questions.map((q) => (
                <View key={q.id} style={styles.questionBlock}>
                  <Text style={styles.questionText}>• {q.question}</Text>
                  {q.options.map((opt, optIdx) => {
                    const chosen = answersMap[q.id] === opt.score;
                    return (
                      <Pressable
                        key={optIdx}
                        onPress={() =>
                          setAnswersMap((prev) => ({ ...prev, [q.id]: opt.score }))
                        }
                        style={[styles.optionRow, chosen ? styles.optionRowChosen : undefined]}
                      >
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
            </ChubbyCard>

            {/* Cẩm Nang Sơ Cứu 60 Giây (Offline-Ready) */}
            <ChubbyCard>
              <Text style={styles.cardTitle}>⚡ Cẩm Nang Sơ Cứu 60 Giây (Đọc Được Khi Mất Mạng)</Text>
              {FIRST_AID_GUIDES_60S.map((guide) => {
                const open = expandedFirstAidId === guide.id;
                return (
                  <Pressable
                    key={guide.id}
                    onPress={() => setExpandedFirstAidId(open ? '' : guide.id)}
                    style={styles.firstAidItem}
                  >
                    <Text style={styles.firstAidTitle}>
                      {guide.emoji} {guide.titleVi} {open ? '▲' : '▼'}
                    </Text>
                    {open && (
                      <View style={{ marginTop: 8, gap: 6 }}>
                        <Text style={styles.dangerLine}>🔎 Nhận biết: {guide.dangerNoteVi}</Text>
                        {guide.steps60sVi.map((st, idx) => (
                          <Text key={idx} style={styles.stepLine}>
                            {idx + 1}. {st}
                          </Text>
                        ))}
                        <Text style={styles.neverDoLine}>🚫 {guide.neverDoVi}</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </ChubbyCard>
          </>
        )}

        {/* PHÂN MỤC 2: ĐƠN THUỐC ĐỒNG BỘ GIA ĐÌNH & SỔ TIÊM CHỦNG THEO TUỔI */}
        {subTab === 'meds_vaccine' && (
          <>
            <ChubbyCard>
              <Text style={styles.cardTitle}>
                💊 Đơn Thuốc Hôm Nay (Đồng Bộ &quot;Ba Mẹ Cùng Chăm&quot;)
              </Text>
              <Text style={styles.subInfo}>
                Chẩn đoán: {activeMedicalRecord.diagnosis} • {activeMedicalRecord.vetName}
              </Text>

              {activeMedicalRecord.todayDoseSchedule.map((dose, idx) => (
                <View key={idx} style={styles.doseCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.doseTime}>
                      ⏰ Cữ {dose.scheduledTime} • {dose.medicineName}
                    </Text>
                    <Text style={styles.doseInstruction}>{dose.dosageInstruction}</Text>
                    {dose.isCompleted && (
                      <Text style={styles.familyCompletedBadge}>
                        👨‍👩‍👧 {dose.completedByName} đã cho uống (Đã khóa chống uống trùng!)
                      </Text>
                    )}
                  </View>

                  <Pressable
                    onPress={async () => {
                      const res = await tickFamilyMedicationDose(dose.scheduledTime);
                      setPraiseMsg(res.message);
                      if (!res.alreadyTaken) {
                        setPraiseCount((c) => c + 1);
                      }
                    }}
                    style={[
                      styles.tickPillBtn,
                      dose.isCompleted ? styles.tickPillDone : undefined,
                    ]}
                  >
                    <Text style={styles.tickPillText}>
                      {dose.isCompleted ? '✅ Đã uống' : 'Tick uống'}
                    </Text>
                  </Pressable>
                </View>
              ))}

              <PillPraiseBanner
                petName={selectedPet.name}
                species={selectedPet.species}
                message={praiseMsg}
                triggerCount={praiseCount}
              />
            </ChubbyCard>

            {/* Hỏi thăm tự động sau 3 ngày khám */}
            {activeMedicalRecord.followUpCheck && (
              <ChubbyCard backgroundColor={PAWFECT_THEME.colors.backgroundSoftApricot}>
                <Text style={styles.cardTitle}>📸 Phản Hồi Tiến Triển Sau 3 Ngày Khám</Text>
                <Text style={styles.subInfo}>
                  {activeMedicalRecord.followUpCheck.promptQuestion}
                </Text>

                {activeMedicalRecord.followUpCheck.ownerReplyNote ? (
                  <Text style={styles.familyCompletedBadge}>
                    ✅ Đã gửi cho Bác sĩ Nam: &ldquo;
                    {activeMedicalRecord.followUpCheck.ownerReplyNote}&rdquo;
                  </Text>
                ) : (
                  <View style={{ marginTop: 10, gap: 8 }}>
                    <TextInput
                      value={followUpText}
                      onChangeText={setFollowUpText}
                      placeholder="Nhập tình trạng da/ăn uống của bé để Bác sĩ xem..."
                      style={styles.input}
                    />
                    <JellyPawButton
                      variant="mint"
                      emoji="💌"
                      label="Gửi Tình Trạng & Ảnh Vết Thương Cho Bác Sĩ"
                      onPress={async () => {
                        if (!followUpText.trim()) return;
                        await replyThreeDayFollowUp(followUpText.trim());
                        setFollowUpText('');
                      }}
                    />
                  </View>
                )}
              </ChubbyCard>
            )}

            {/* Phác đồ nhắc lịch tự động theo độ tuổi */}
            <ChubbyCard>
              <Text style={styles.cardTitle}>
                🛡️ Sổ Tiêm Chủng & Phác Đồ Nhắc Lịch Theo Độ Tuổi
              </Text>
              {lifecyclePlan.map((rec, i) => (
                <View key={i} style={styles.lifecycleItem}>
                  <Text style={{ fontSize: 22 }}>{rec.badgeEmoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.doseTime}>{rec.titleVi}</Text>
                    <Text style={styles.doseInstruction}>{rec.reasonVi}</Text>
                  </View>
                </View>
              ))}
            </ChubbyCard>
          </>
        )}

        {/* PHÂN MỤC 3: NHẬT KÝ LƯU CHUỒNG PET HOTEL STORY & THƯỞNG SÚP TỪ XA */}
        {subTab === 'pet_hotel' && (
          <>
            <ChubbyCard backgroundColor={PAWFECT_THEME.colors.backgroundSoftApricot}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>
                  🏡 Phòng {activeHotelSession.cageCode} • Bé {activeHotelSession.petName}
                </Text>
                <Text style={styles.liveRoomPill}>● Máy lạnh 26°C</Text>
              </View>
              <Text style={styles.subInfo}>{activeHotelSession.branchName}</Text>

              {activeHotelSession.diaries.map((d) => (
                <View key={d.id} style={styles.storyCard}>
                  <View style={styles.videoPreviewBox}>
                    <Text style={{ fontSize: 38 }}>🐱🪶🎬</Text>
                    <Text style={styles.videoTag}>▶ Story Clip 10s Hôm Nay Của Bé</Text>
                  </View>

                  <Text style={styles.storyLine}>🥣 Ăn uống: {d.appetiteStatus}</Text>
                  <Text style={styles.storyLine}>🌱 Vệ sinh: {d.pottyStatus}</Text>
                  <Text style={styles.storyLine}>💗 Tâm trạng: {d.moodStatus}</Text>
                  {d.staffCaption && (
                    <Text style={styles.storyQuote}>&ldquo;{d.staffCaption}&rdquo;</Text>
                  )}
                </View>
              ))}

              <JellyPawButton
                emoji="🥫"
                label="Thưởng Nóng 1 Súp CIAO Tại Chuồng (+15.000đ)"
                onPress={async () => {
                  const msg = await sendRemoteHotelTreat(
                    '1 Thanh Súp Thưởng CIAO Cá Ngừ & Sò Điệp',
                    15000,
                  );
                  setConfettiKey((k) => k + 1);
                  setHotelToast(msg);
                }}
                style={{ marginTop: 12 }}
              />

              {hotelToast && (
                <Text style={[styles.familyCompletedBadge, { marginTop: 10 }]}>{hotelToast}</Text>
              )}
            </ChubbyCard>
          </>
        )}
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
    fontSize: 20,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  subTabsBar: {
    flexDirection: 'row',
    gap: 8,
  },
  subTabPill: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 9,
    borderRadius: PAWFECT_THEME.radii.pill,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    alignItems: 'center',
  },
  subTabPillActive: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintBubble,
    borderColor: PAWFECT_THEME.colors.secondaryMintBubble,
  },
  subTabText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  subTabTextActive: {
    color: '#FFFFFF',
  },
  sosFeedbackBox: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.secondaryMintBubble,
  },
  sosFeedbackText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
    lineHeight: 18,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
    marginBottom: 6,
  },
  subInfo: {
    fontSize: 12,
    color: PAWFECT_THEME.colors.textLatte,
    lineHeight: 17,
  },
  flowPickerRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 8,
  },
  flowChip: {
    flex: 1,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    alignItems: 'center',
  },
  flowChipActive: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  flowChipText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  questionBlock: {
    marginTop: 10,
    gap: 6,
  },
  questionText: {
    fontSize: 13,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  optionRow: {
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  optionRowChosen: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  optionText: {
    fontSize: 12,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  trafficLightBox: {
    marginTop: 12,
    borderRadius: 16,
    padding: 12,
    gap: 4,
  },
  trafficGreen: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
  },
  trafficYellow: {
    backgroundColor: PAWFECT_THEME.colors.accentButterSoft,
  },
  trafficRed: {
    backgroundColor: PAWFECT_THEME.colors.dangerBerrySoft,
  },
  trafficHeadline: {
    fontSize: 13.5,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  trafficAdvice: {
    fontSize: 12,
    color: PAWFECT_THEME.colors.textCocoa,
    lineHeight: 18,
  },
  firstAidItem: {
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: 16,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  firstAidTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  dangerLine: {
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  stepLine: {
    fontSize: 12,
    color: PAWFECT_THEME.colors.textCocoa,
    lineHeight: 18,
  },
  neverDoLine: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.dangerBerryNose,
    backgroundColor: PAWFECT_THEME.colors.dangerBerrySoft,
    padding: 8,
    borderRadius: 10,
  },
  doseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: 16,
    padding: 12,
    marginTop: 10,
  },
  doseTime: {
    fontSize: 13,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  doseInstruction: {
    marginTop: 2,
    fontSize: 12,
    color: PAWFECT_THEME.colors.textLatte,
  },
  familyCompletedBadge: {
    marginTop: 4,
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  tickPillBtn: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
  },
  tickPillDone: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintBubble,
  },
  tickPillText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 12.5,
    color: PAWFECT_THEME.colors.textCocoa,
  },
  lifecycleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: 16,
    padding: 12,
    marginTop: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  liveRoomPill: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    color: PAWFECT_THEME.colors.secondaryMintDark,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: PAWFECT_THEME.radii.pill,
  },
  storyCard: {
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    gap: 6,
  },
  videoPreviewBox: {
    height: 115,
    borderRadius: 14,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  videoTag: {
    marginTop: 6,
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  storyLine: {
    fontSize: 12.5,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  storyQuote: {
    marginTop: 4,
    fontSize: 12,
    fontStyle: 'italic',
    color: PAWFECT_THEME.colors.textLatte,
  },
});
