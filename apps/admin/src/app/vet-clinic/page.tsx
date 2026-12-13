'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  MedicalRecordCardDto,
  SosAlertCardDto,
  SosAlertStatus,
} from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { FALLBACK_PETS } from '@/lib/api-client';
import {
  acknowledgeSosApi,
  createVetMedicalRecordApi,
  FALLBACK_MEDICAL_RECORDS,
  fetchActiveSosAlerts,
  fetchLiveMedicalRecords,
  sendVetFollowUpFeedbackApi,
} from '@/lib/vet-admin-client';

function playClinicSosChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [740, 988, 740].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.18);
      gain.gain.setValueAtTime(0.14, ctx.currentTime + idx * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.18 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.18);
      osc.stop(ctx.currentTime + idx * 0.18 + 0.16);
    });
  } catch {
    // ignore
  }
}

const PRESCRIPTION_TEMPLATES = [
  {
    label: '🐾 Mẫu Viêm da dị ứng',
    diagnosis: 'Viêm da kích ứng dị ứng thực phẩm (Food Allergy Dermatitis)',
    medName: 'Apoquel 3.6mg (Giảm ngứa da)',
    dosage: '1/2 viên nén sau ăn',
    times: ['08:00', '20:00'],
    recommendedSku: 'VET-DOG-DERMA-15KG',
  },
  {
    label: '🤢 Mẫu Viêm dạ dày nhẹ',
    diagnosis: 'Rối loạn tiêu hóa & kích ứng niêm mạc dạ dày cấp',
    medName: 'Men vi sinh FortiFlora & Bảo vệ niêm mạc',
    dosage: '1 gói trộn thức ăn mềm dễ tiêu',
    times: ['08:30', '19:30'],
    recommendedSku: 'VET-RECOVERY-CAN',
  },
  {
    label: '🐱 Mẫu Viêm tiết niệu mèo',
    diagnosis: 'Viêm bàng quang & cặn tinh thể tiết niệu mèo (FLUTD)',
    medName: 'Viên bảo vệ bàng quang Cystaid Plus',
    dosage: '1 viên nang trộn pate ẩm',
    times: ['09:00', '21:00'],
    recommendedSku: 'VET-CAT-URINARY-15KG',
  },
];

export default function VetClinicPortalPage() {
  const [sosList, setSosList] = useState<SosAlertCardDto[]>([]);
  const [records, setRecords] = useState<MedicalRecordCardDto[]>(FALLBACK_MEDICAL_RECORDS);

  const [selectedPetId, setSelectedPetId] = useState(FALLBACK_PETS[0].id);
  const [weightKg, setWeightKg] = useState('3.8');
  const [tempC, setTempC] = useState('38.5');
  const [symptoms, setSymptoms] = useState('Bé gãi tai trái nhiều và hơi mẩn đỏ vùng bụng.');
  const [diagnosis, setDiagnosis] = useState(PRESCRIPTION_TEMPLATES[0].diagnosis);
  const [medName, setMedName] = useState(PRESCRIPTION_TEMPLATES[0].medName);
  const [dosage, setDosage] = useState(PRESCRIPTION_TEMPLATES[0].dosage);
  const [recommendedSku, setRecommendedSku] = useState(PRESCRIPTION_TEMPLATES[0].recommendedSku);
  const [vetReplyText, setVetReplyText] = useState(
    'Tuyệt vời quá! Ba Mẹ duy trì cho bé uống nốt 2 ngày thuốc còn lại và ăn hạt thủy phân nhé!',
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const [alerts, medList] = await Promise.all([
        fetchActiveSosAlerts(),
        fetchLiveMedicalRecords(),
      ]);
      setSosList(alerts);
      setRecords(medList);
    }
    void load();
    const onLive = () => void load();
    window.addEventListener('pawfect:live-update', onLive);
    window.addEventListener('pawfect:branch-filter-changed', onLive);
    return () => {
      window.removeEventListener('pawfect:live-update', onLive);
      window.removeEventListener('pawfect:branch-filter-changed', onLive);
    };
  }, []);

  async function handleAcknowledgeSos(sos: SosAlertCardDto) {
    playClinicSosChime();
    await acknowledgeSosApi(sos.id, SosAlertStatus.ACKNOWLEDGED);
    setSosList((prev) =>
      prev.map((item) =>
        item.id === sos.id
          ? {
              ...item,
              status: SosAlertStatus.ACKNOWLEDGED,
              acknowledgedAt: new Date().toISOString(),
            }
          : item,
      ),
    );
    setToast(
      `🚑 Đã bật đèn ưu tiên Phòng Cấp Cứu & báo lại lên App cho gia đình bé ${sos.petName} yên tâm trên đường tới!`,
    );
  }

  async function handleSaveMedicalRecord(e: React.FormEvent) {
    e.preventDefault();
    const pet = FALLBACK_PETS.find((p) => p.id === selectedPetId) || FALLBACK_PETS[0];
    const nextWeek = new Date(Date.now() + 7 * 24 * 3600_000).toISOString();

    await createVetMedicalRecordApi({
      petId: pet.id,
      weightAtVisitKg: Number(weightKg) || pet.weightKg,
      temperatureC: Number(tempC) || 38.5,
      symptoms,
      diagnosis,
      treatmentNotes: 'Theo dõi sát phản ứng thuốc, tái khám sau 7 ngày.',
      attachmentUrls: [],
      nextFollowUpDate: nextWeek,
      generalAdvice: 'Uống đủ nước sạch và dùng đúng thức ăn y tế chỉ định.',
      recommendedProductIds: [recommendedSku],
      prescriptionItems: [
        {
          medicineName: medName,
          dosageInstruction: dosage,
          scheduleTimes: ['08:00', '20:00'],
          durationDays: 5,
        },
      ],
    });

    const today = new Date().toISOString().slice(0, 10);
    const newRec: MedicalRecordCardDto = {
      id: `med-${Date.now()}`,
      petId: pet.id,
      petName: `${pet.name} (${pet.breed})`,
      vetName: 'BS. Đỗ Hoàng Nam',
      visitDate: new Date().toISOString(),
      weightAtVisitKg: Number(weightKg) || pet.weightKg,
      temperatureC: Number(tempC) || 38.5,
      symptoms,
      diagnosis,
      treatmentNotes: 'Tự động bật báo thức uống thuốc 08:00 & 20:00 cho cả gia đình.',
      attachmentUrls: [],
      nextFollowUpDate: nextWeek,
      generalAdvice: 'Ăn hạt y tế chuyên biệt theo chỉ định Bác sĩ.',
      recommendedProductIds: [recommendedSku],
      todayDoseSchedule: [
        {
          prescriptionItemId: `pi-${Date.now()}`,
          medicineName: medName,
          dosageInstruction: dosage,
          scheduledDate: today,
          scheduledTime: '08:00',
          isCompleted: false,
          completedByName: null,
          completedAt: null,
        },
        {
          prescriptionItemId: `pi-${Date.now()}-2`,
          medicineName: medName,
          dosageInstruction: dosage,
          scheduledDate: today,
          scheduledTime: '20:00',
          isCompleted: false,
          completedByName: null,
          completedAt: null,
        },
      ],
      followUpCheck: {
        id: `fu-${Date.now()}`,
        dueAt: new Date(Date.now() + 3 * 24 * 3600_000).toISOString(),
        promptQuestion: `Sau 3 ngày điều trị "${diagnosis}", tình trạng bé ${pet.name} thế nào rồi ạ?`,
        ownerReplyNote: null,
        ownerPhotoUrls: [],
        vetFeedbackNote: null,
        repliedAt: null,
      },
    };

    setRecords((prev) => [newRec, ...prev]);
    setToast(
      `🩺 Đã lưu Bệnh án điện tử, gắn thức ăn y tế "${recommendedSku}", đồng bộ lịch nhắc thuốc 08:00/20:00 về máy gia đình & hẹn hỏi thăm sau 3 ngày!`,
    );
  }

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div>
          <h1 className="text-2xl font-extrabold text-cocoa md:text-3xl">
            🩺 Phòng Khám Bác Sĩ Thú Y, Tiếp Nhận Cấp Cứu SOS & Bệnh Án Điện Tử
          </h1>
          <p className="mt-1 text-sm text-cocoa-latte">
            Nhận còi báo động SOS kèm dị ứng trước khi khách tới cửa, kê đơn nhắc giờ đồng bộ gia
            đình và theo dõi phản hồi sau 3 ngày khám.
          </p>
        </div>

        {/* BANNER ĐỎ CẢNH BÁO CA CẤP CỨU SOS ĐANG TRÊN ĐƯỜNG TỚI */}
        {sosList.map((sos) => (
          <motion.section
            key={sos.id}
            animate={
              sos.status === SosAlertStatus.INCOMING
                ? { scale: [1, 1.01, 1] }
                : { scale: 1 }
            }
            transition={{ duration: 1.2, repeat: Infinity }}
            className="mt-6 rounded-hero border-2 border-berry bg-berry-soft p-6 shadow-warm"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-berry px-3.5 py-1 text-xs font-extrabold text-white">
                    🚨 CẤP CỨU SOS • ĐANG TRÊN ĐƯỜNG TỚI ({sos.etaMinutes} PHÚT NỮA)
                  </span>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-cocoa">
                    {sos.branchName}
                  </span>
                </div>

                <h2 className="text-xl font-extrabold text-cocoa">
                  Bé {sos.petName} ({sos.petBreed} • {sos.petWeightKg}kg) — {sos.emergencyType}
                </h2>
                <p className="text-xs font-semibold text-cocoa">
                  Triệu chứng khách báo: &ldquo;{sos.symptomSummary}&rdquo; • Chủ:{' '}
                  {sos.customerName} ({sos.customerPhone})
                </p>

                {sos.criticalAllergies.length > 0 && (
                  <p className="inline-block rounded-xl bg-white px-3 py-1 text-xs font-extrabold text-berry">
                    ⚠️ CẢNH BÁO DỊ ỨNG TRƯỚC KHI TIÊM/CHO UỐNG:{' '}
                    {sos.criticalAllergies.join(', ')}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                {sos.status === SosAlertStatus.INCOMING ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => void handleAcknowledgeSos(sos)}
                    className="rounded-full bg-berry px-6 py-3 text-xs font-extrabold text-white shadow-sm hover:opacity-95"
                  >
                    🔔 Phát Chuông & Chuẩn Bị Bàn Cấp Cứu Ngay
                  </motion.button>
                ) : (
                  <span className="rounded-full bg-mint px-5 py-2.5 text-xs font-extrabold text-white">
                    ✅ Phòng Cấp Cứu Đã Sẵn Sàng Đón Bé
                  </span>
                )}
              </div>
            </div>
          </motion.section>
        ))}

        {toast && (
          <div className="mt-5 rounded-2xl bg-mint-soft px-4 py-3 text-xs font-extrabold text-mint-dark">
            {toast}
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Cột trái: Form Lập Bệnh Án & Kê Đơn Nhắc Giờ */}
          <form
            onSubmit={handleSaveMedicalRecord}
            className="space-y-4 rounded-chubby border border-cream-border bg-white p-6 shadow-warm lg:col-span-6"
          >
            <h2 className="text-lg font-extrabold text-cocoa">
              📝 Lập Bệnh Án & Kê Đơn Thuốc Đồng Bộ Gia Đình
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {PRESCRIPTION_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => {
                    setDiagnosis(tpl.diagnosis);
                    setMedName(tpl.medName);
                    setDosage(tpl.dosage);
                    setRecommendedSku(tpl.recommendedSku);
                  }}
                  className="rounded-full bg-mint-soft px-3 py-1.5 text-xs font-extrabold text-mint-dark hover:bg-mint hover:text-white"
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-cocoa">Bệnh nhân nhí</label>
                <select
                  value={selectedPetId}
                  onChange={(e) => setSelectedPetId(e.target.value)}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-extrabold text-cocoa"
                >
                  {FALLBACK_PETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.breed})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-cocoa">Cân nặng (kg)</label>
                <input
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-bold text-cocoa"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-cocoa">Thân nhiệt (°C)</label>
                <input
                  value={tempC}
                  onChange={(e) => setTempC(e.target.value)}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-bold text-cocoa"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-cocoa">Triệu chứng lâm sàng</label>
              <input
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-xs text-cocoa"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-cocoa">Chẩn đoán của Bác sĩ</label>
              <input
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2.5 text-xs font-bold text-cocoa"
                required
              />
            </div>

            <div className="rounded-2xl bg-cream-apricot p-4 space-y-2.5">
              <p className="text-xs font-extrabold text-cocoa">
                💊 Thuốc kê đơn (Tự bật báo thức 08:00 &amp; 20:00 trên máy cả nhà)
              </p>
              <input
                value={medName}
                onChange={(e) => setMedName(e.target.value)}
                placeholder="Tên thuốc..."
                className="w-full rounded-xl border border-cream-border bg-white px-3 py-2 text-xs font-bold text-cocoa"
              />
              <input
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                placeholder="Liều lượng & cách dùng..."
                className="w-full rounded-xl border border-cream-border bg-white px-3 py-2 text-xs text-cocoa"
              />
              <div>
                <label className="mb-1 block text-[11px] font-extrabold text-mint-dark">
                  💚 Gắn mã Thức ăn Y tế Bác sĩ khuyên dùng (Hiện huy hiệu xanh ở Pet Shop):
                </label>
                <select
                  value={recommendedSku}
                  onChange={(e) => setRecommendedSku(e.target.value)}
                  className="w-full rounded-xl border border-cream-border bg-white px-3 py-2 text-xs font-bold text-cocoa"
                >
                  <option value="VET-DOG-DERMA-15KG">
                    VET-DOG-DERMA-15KG • Hạt Y Tế Thủy Phân Viêm Da &amp; Dị Ứng
                  </option>
                  <option value="VET-CAT-URINARY-15KG">
                    VET-CAT-URINARY-15KG • Hạt Y Tế Tiết Niệu &amp; Ngừa Sỏi Mèo
                  </option>
                  <option value="VET-RECOVERY-CAN">
                    VET-RECOVERY-CAN • Pate Siêu Dinh Dưỡng Phục Hồi Sau Bệnh
                  </option>
                </select>
              </div>
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.96 }}
              className="w-full rounded-full bg-mint py-3 text-xs font-extrabold text-white shadow-sm hover:bg-mint-dark"
            >
              🩺 Lưu Bệnh Án • Bật Nhắc Giờ Uống Thuốc &amp; Lịch Hỏi Thăm 3 Ngày
            </motion.button>
          </form>

          {/* Cột phải: Bệnh án gần đây, Trạng thái uống thuốc gia đình & Phản hồi sau 3 ngày */}
          <div className="space-y-5 lg:col-span-6">
            {records.map((rec) => (
              <section
                key={rec.id}
                className="rounded-chubby border border-cream-border bg-white p-6 shadow-warm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-mint-soft px-3 py-0.5 text-[11px] font-extrabold text-mint-dark">
                      {rec.vetName} • {rec.temperatureC}°C • {rec.weightAtVisitKg}kg
                    </span>
                    <h3 className="mt-1.5 text-lg font-extrabold text-cocoa">{rec.petName}</h3>
                    <p className="text-xs font-bold text-peach-hover">Chẩn đoán: {rec.diagnosis}</p>
                  </div>
                </div>

                {/* Tiến độ uống thuốc hôm nay đồng bộ từ gia đình */}
                <div className="mt-4 rounded-2xl bg-cream p-3.5 space-y-2">
                  <p className="text-xs font-extrabold text-cocoa">
                    👨‍👩‍👧 Tiến độ uống thuốc tại nhà hôm nay (Chống uống trùng liều):
                  </p>
                  {rec.todayDoseSchedule.map((dose, idx) => (
                    <div
                      key={`${dose.prescriptionItemId}-${idx}`}
                      className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs"
                    >
                      <span>
                        ⏰ <strong>{dose.scheduledTime}</strong> • {dose.medicineName}
                      </span>
                      {dose.isCompleted ? (
                        <span className="rounded-full bg-mint-soft px-2.5 py-0.5 text-[11px] font-extrabold text-mint-dark">
                          ✅ {dose.completedByName} đã cho uống
                        </span>
                      ) : (
                        <span className="rounded-full bg-biscuit-soft px-2.5 py-0.5 text-[11px] font-bold text-cocoa">
                          ⏳ Chờ tới cữ
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Hộp Phản hồi sau 3 ngày khám của chủ nuôi */}
                {rec.followUpCheck && (
                  <div className="mt-4 rounded-2xl border border-peach/40 bg-peach-soft/30 p-4">
                    <p className="text-xs font-extrabold text-cocoa">
                      📸 Phản hồi tình trạng bé sau 3 ngày điều trị:
                    </p>
                    {rec.followUpCheck.ownerReplyNote ? (
                      <>
                        <p className="mt-1 text-xs italic text-cocoa">
                          &ldquo;{rec.followUpCheck.ownerReplyNote}&rdquo;
                        </p>
                        {rec.followUpCheck.vetFeedbackNote ? (
                          <p className="mt-2 rounded-xl bg-white p-2.5 text-xs font-bold text-mint-dark">
                            🩺 Bác sĩ đã nhắn lại: {rec.followUpCheck.vetFeedbackNote}
                          </p>
                        ) : (
                          <div className="mt-2.5 flex gap-2">
                            <input
                              value={vetReplyText}
                              onChange={(e) => setVetReplyText(e.target.value)}
                              className="flex-1 rounded-xl border border-cream-border bg-white px-3 py-1.5 text-xs text-cocoa"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                await sendVetFollowUpFeedbackApi(
                                  rec.followUpCheck!.id,
                                  vetReplyText,
                                );
                                setRecords((prev) =>
                                  prev.map((r) =>
                                    r.id === rec.id && r.followUpCheck
                                      ? {
                                          ...r,
                                          followUpCheck: {
                                            ...r.followUpCheck,
                                            vetFeedbackNote: vetReplyText,
                                          },
                                        }
                                      : r,
                                  ),
                                );
                              }}
                              className="rounded-full bg-peach px-3.5 py-1.5 text-xs font-extrabold text-white"
                            >
                              Gửi lời dặn
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="mt-1 text-xs text-cocoa-latte">
                        Hệ thống Cron 08:00 sáng sẽ tự động gửi câu hỏi thăm về máy khách khi đủ 3
                        ngày.
                      </p>
                    )}
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>
    </AdminPortalNav>
  );
}
