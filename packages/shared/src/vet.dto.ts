import { z } from 'zod';
import {
  CareReminderType,
  PetSpecies,
  SosAlertStatus,
  TriageTrafficLight,
} from './enums';

// ============================================================================
// OFFLINE-READY 60-SECOND FIRST AID CARDS (HOẠT ĐỘNG 100% KHI MẤT MẠNG)
// ============================================================================

export interface FirstAidCard60s {
  id: string;
  titleVi: string;
  emoji: string;
  dangerNoteVi: string;
  steps60sVi: string[];
  neverDoVi: string;
}

export const FIRST_AID_GUIDES_60S: FirstAidCard60s[] = [
  {
    id: 'choking',
    titleVi: 'Hóc xương / Dị vật chèn đường thở',
    emoji: '🦴',
    dangerNoteVi: 'Bé há miệng thở gấp, lấy chân cào mõm, nướu chuyển tím tái.',
    steps60sVi: [
      'Giữ bình tĩnh, mở miệng bé kiểm tra dưới ánh đèn xem có thấy rõ dị vật ở họng ngoài không.',
      'Nếu thấy rõ sát ngoài, dùng nhíp đầu tù gắp nhẹ theo chiều ngang — không ấn sâu thêm.',
      'Nếu không gắp được: Bế dốc nhẹ phần thân sau cao hơn đầu, vỗ dứt khoát 4–5 nhịp giữa hai bả vai bé rồi bấm nút SOS chạy ngay tới phòng khám.',
    ],
    neverDoVi: 'Tuyệt đối KHÔNG thọc tay sâu mù quáng vào họng dễ đẩy xương cắm sâu hơn hoặc bị bé hoảng cắn.',
  },
  {
    id: 'poison_chocolate',
    titleVi: 'Ăn nhầm Socola, Nho, Thuốc người hoặc Bả độc',
    emoji: '🍫',
    dangerNoteVi: 'Nôn mửa liên tục, chảy dãi bọt mép, run giật cơ hoặc lờ đờ.',
    steps60sVi: [
      'Chụp ngay ảnh vỏ hộp thuốc / loại thức ăn / mẫu chất nôn để bác sĩ biết chính xác hoạt chất giải độc.',
      'Lấy sạch phần thức ăn/bả còn sót trong miệng bé bằng khăn ẩm và cho bé ở nơi thoáng mát.',
      'Bấm nút Cấp cứu SOS trên App ngay để phòng khám chuẩn bị sẵn dịch truyền & than hoạt tính y tế.',
    ],
    neverDoVi: 'KHÔNG tự ý đổ nước muối đặc hay oxy già gây nôn tại nhà khi bé đang lả người/co giật (nguy cơ sặc phổi tử vong).',
  },
  {
    id: 'heatstroke',
    titleVi: 'Sốc nhiệt / Say nắng cấp tính',
    emoji: '☀️',
    dangerNoteVi: 'Thở hổn hển rất nhanh, lưỡi đỏ sẫm thè dài, thân nhiệt nóng rực > 40°C.',
    steps60sVi: [
      'Đưa ngay bé vào phòng máy lạnh hoặc bóng râm có quạt mát thổi thoảng.',
      'Dùng khăn thấm nước MÁT VỪA PHẢI đắp vào bẹn, nách, bụng và đệm bàn chân của bé.',
      'Cho nhấp từng chút nước mát nếu bé còn tỉnh táo và đưa ngay tới phòng khám kiểm tra đông máu.',
    ],
    neverDoVi: 'Tuyệt đối KHÔNG dội nước đá lạnh trực tiếp lên toàn thân (gây co mạch đột ngột làm nhiệt không thoát ra được!).',
  },
  {
    id: 'seizure',
    titleVi: 'Co giật / Động kinh đột ngột',
    emoji: '⚡',
    dangerNoteVi: 'Bé ngã nghiêng cứng đờ, bốn chân đạp khoảng không, mất ý thức tạm thời.',
    steps60sVi: [
      'Dọn sạch đồ vật cứng/sắc nhọn xung quanh và lót gối/khăn mềm dưới đầu bé để chống va đập.',
      'Tắt bớt đèn sáng gắt, giữ không gian yên tĩnh và bấm đồng hồ đếm chính xác cơn giật kéo dài bao nhiêu giây.',
      'Ngay khi cơn giật dịu hoặc kéo dài quá 90 giây, bấm SOS đưa bé đi cấp cứu hạ cơn ngay.',
    ],
    neverDoVi: 'Tuyệt đối KHÔNG nhét ngón tay hay muỗng cứng vào miệng bé (thú cưng không tự nuốt lưỡi, làm vậy sẽ gãy răng bé).',
  },
];

// ============================================================================
// 30-SECOND MIDNIGHT SYMPTOM TRIAGE ENGINE (ĐÈN GIAO THÔNG XANH / VÀNG / ĐỎ)
// ============================================================================

export interface TriageOptionItem {
  label: string;
  score: number;
}

export interface TriageQuestionItem {
  id: string;
  question: string;
  options: TriageOptionItem[];
}

export interface SymptomTriageFlowDto {
  id: string;
  code: string;
  symptomCategory: string;
  title: string;
  iconEmoji: string;
  questions: TriageQuestionItem[];
  greenAdvice: string;
  yellowAdvice: string;
  redEmergencyAdvice: string;
}

export interface TriageEvaluationResultDto {
  totalScore: number;
  trafficLight: TriageTrafficLight;
  headlineVi: string;
  adviceVi: string;
  recommendedAction: 'HOME_MONITOR' | 'BOOK_VET_SOON' | 'TRIGGER_SOS_NOW';
}

export function evaluateSymptomTriageScore(params: {
  selectedScores: number[];
  flow: Pick<SymptomTriageFlowDto, 'greenAdvice' | 'yellowAdvice' | 'redEmergencyAdvice'>;
}): TriageEvaluationResultDto {
  const totalScore = params.selectedScores.reduce((acc, s) => acc + s, 0);

  if (totalScore >= 8) {
    return {
      totalScore,
      trafficLight: TriageTrafficLight.RED_SOS,
      headlineVi: '🔴 ĐÈN ĐỎ — CẦN CẤP CỨU THÚ Y NGAY!',
      adviceVi: params.flow.redEmergencyAdvice,
      recommendedAction: 'TRIGGER_SOS_NOW',
    };
  }

  if (totalScore >= 3) {
    return {
      totalScore,
      trafficLight: TriageTrafficLight.YELLOW,
      headlineVi: '🟡 ĐÈN VÀNG — NÊN ĐẶT LỊCH BÁC SĨ TRONG 12–24H',
      adviceVi: params.flow.yellowAdvice,
      recommendedAction: 'BOOK_VET_SOON',
    };
  }

  return {
    totalScore,
    trafficLight: TriageTrafficLight.GREEN,
    headlineVi: '🟢 ĐÈN XANH — THEO DÕI NHẸ NHÀNG TẠI NHÀ',
    adviceVi: params.flow.greenAdvice,
    recommendedAction: 'HOME_MONITOR',
  };
}

// ============================================================================
// LIFECYCLE CARE ENGINE (PHÁC ĐỒ TỰ ĐỘNG THEO ĐỘ TUỔI)
// ============================================================================

export interface LifecycleRecommendationDto {
  type: CareReminderType;
  titleVi: string;
  reasonVi: string;
  suggestedDueIso: string;
  badgeEmoji: string;
}

export function computeLifecycleCarePlan(params: {
  species: PetSpecies;
  birthDateIso: string | null;
  isNeutered: boolean;
  lastVaccineDateIso?: string | null;
}): LifecycleRecommendationDto[] {
  const now = new Date();
  const birth = params.birthDateIso ? new Date(params.birthDateIso) : null;
  const ageMonths = birth
    ? Math.max(1, Math.round((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24 * 30.4)))
    : 18;

  const plan: LifecycleRecommendationDto[] = [];

  // 1. Vaccine định kỳ theo tháng tuổi
  const nextVaccine = new Date(now);
  if (ageMonths <= 4) {
    nextVaccine.setDate(nextVaccine.getDate() + 21);
    plan.push({
      type: CareReminderType.VACCINATION,
      titleVi:
        params.species === PetSpecies.CAT
          ? 'Mũi Vaccine 4 bệnh Mèo con + Dại'
          : 'Mũi Vaccine 7 bệnh Cún con + Dại',
      reasonVi: `Bé đang ở giai đoạn vàng ${ageMonths} tháng tuổi, cần tiêm đủ mũi cơ bản tạo miễn dịch.`,
      suggestedDueIso: nextVaccine.toISOString(),
      badgeEmoji: '💉',
    });
  } else {
    const base = params.lastVaccineDateIso ? new Date(params.lastVaccineDateIso) : now;
    const annual = new Date(base);
    annual.setFullYear(annual.getFullYear() + 1);
    if (annual < now) annual.setDate(now.getDate() + 14);
    plan.push({
      type: CareReminderType.VACCINATION,
      titleVi: 'Tiêm nhắc Vaccine Tổng hợp & Phòng Dại hàng năm',
      reasonVi: 'Duy trì kháng thể bảo vệ bé suốt cả năm và nhận huy hiệu Dũng Sĩ Tiêm Phòng!',
      suggestedDueIso: annual.toISOString(),
      badgeEmoji: '🛡️',
    });
  }

  // 2. Nhỏ gáy trị ve rận hàng tháng & Tẩy giun 3 tháng
  const nextSpot = new Date(now);
  nextSpot.setDate(nextSpot.getDate() + 30);
  plan.push({
    type: CareReminderType.FLEA_TICK_SPOT,
    titleVi: 'Nhỏ gáy ngừa Ve, Rận & Giun tim định kỳ hàng tháng',
    reasonVi: 'Bảo vệ da lông bé luôn sạch khỏe khi đi dạo công viên.',
    suggestedDueIso: nextSpot.toISOString(),
    badgeEmoji: '💧',
  });

  const nextDeworm = new Date(now);
  nextDeworm.setDate(nextDeworm.getDate() + 90);
  plan.push({
    type: CareReminderType.DEWORMING,
    titleVi: 'Tẩy giun sán đường ruột định kỳ (3 tháng/lần)',
    reasonVi: 'Giúp hệ tiêu hóa bé hấp thu trọn vẹn dinh dưỡng.',
    suggestedDueIso: nextDeworm.toISOString(),
    badgeEmoji: '🌿',
  });

  // 3. Tư vấn triệt sản (6–10 tháng chưa triệt sản) hoặc Tầm soát tuổi già (>= 84 tháng = 7 tuổi)
  if (!params.isNeutered && ageMonths >= 6 && ageMonths <= 14) {
    const consult = new Date(now);
    consult.setDate(consult.getDate() + 10);
    plan.push({
      type: CareReminderType.VET_FOLLOW_UP,
      titleVi: 'Khám & Xét nghiệm máu tiền phẫu trước Triệt sản',
      reasonVi: `Bé đã ${ageMonths} tháng tuổi — độ tuổi lý tưởng nhất để triệt sản an toàn, giảm bệnh lý sinh sản.`,
      suggestedDueIso: consult.toISOString(),
      badgeEmoji: '🩺',
    });
  }

  if (ageMonths >= 84) {
    const senior = new Date(now);
    senior.setDate(senior.getDate() + 15);
    plan.push({
      type: CareReminderType.SENIOR_BLOODWORK,
      titleVi: 'Gói Tầm Soát Sinh Hóa Máu, Gan & Thận Thú Cưng Lớn Tuổi',
      reasonVi: 'Bé đã trên 7 tuổi, nên tầm soát định kỳ 6 tháng/lần để phát hiện sớm bệnh lý.',
      suggestedDueIso: senior.toISOString(),
      badgeEmoji: '💚',
    });
  }

  return plan;
}

// ============================================================================
// VET CLINIC, FAMILY-SYNCED PRESCRIPTIONS, SOS & PET HOTEL SCHEMAS
// ============================================================================

export const CreateVetBookingSchema = z.object({
  branchId: z.string().min(1),
  petId: z.string().min(1),
  scheduledAt: z.string().datetime(),
  symptomNote: z.string().min(2, 'Vui lòng mô tả ngắn triệu chứng hoặc nhu cầu tiêm phòng').max(400),
});

export const PrescriptionItemInputSchema = z.object({
  medicineName: z.string().min(2).max(120),
  dosageInstruction: z.string().min(2).max(160),
  scheduleTimes: z.array(z.string().regex(/^\d{2}:\d{2}$/)).min(1),
  durationDays: z.number().int().min(1).max(90),
});

export const CreateMedicalRecordSchema = z.object({
  petId: z.string().min(1),
  appointmentId: z.string().optional().nullable(),
  weightAtVisitKg: z.number().positive().max(120).optional().nullable(),
  temperatureC: z.number().min(35).max(43).optional().nullable(),
  symptoms: z.string().min(3).max(600),
  diagnosis: z.string().min(3).max(600),
  treatmentNotes: z.string().max(800).optional().nullable(),
  attachmentUrls: z.array(z.string()).default([]),
  nextFollowUpDate: z.string().datetime().optional().nullable(),
  generalAdvice: z.string().max(500).optional().nullable(),
  recommendedProductIds: z.array(z.string()).default([]),
  prescriptionItems: z.array(PrescriptionItemInputSchema).default([]),
});

export type CreateMedicalRecordInput = z.infer<typeof CreateMedicalRecordSchema>;

export const LogMedicationDoseSchema = z.object({
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày phải có dạng YYYY-MM-DD'),
  scheduledTime: z.string().regex(/^\d{2}:\d{2}$/, 'Giờ uống phải có dạng HH:mm'),
  note: z.string().max(200).optional(),
});

export const SubmitFollowUpReplySchema = z.object({
  ownerReplyNote: z.string().min(2, 'Vui lòng chia sẻ tình trạng hiện tại của bé').max(500),
  ownerPhotoUrls: z.array(z.string()).default([]),
});

export const VetReviewFollowUpSchema = z.object({
  vetFeedbackNote: z.string().min(2).max(500),
});

export const RecordVaccinationSchema = z.object({
  petId: z.string().min(1),
  vaccineName: z.string().min(2).max(120),
  doseNumber: z.number().int().min(1).max(10).default(1),
  batchNumber: z.string().max(60).optional().nullable(),
  administeredAt: z.string().datetime().optional(),
  nextDueAt: z.string().datetime().optional().nullable(),
  clinicBranchName: z.string().max(120).optional().nullable(),
});

export type RecordVaccinationInput = z.infer<typeof RecordVaccinationSchema>;

export const TriggerSosAlertSchema = z.object({
  branchId: z.string().optional().nullable(),
  petId: z.string().min(1),
  emergencyType: z.string().min(2).max(100),
  symptomSummary: z.string().min(2).max(500),
  customerLat: z.number().optional().nullable(),
  customerLng: z.number().optional().nullable(),
  etaMinutes: z.number().int().min(1).max(180).default(12),
});

export type TriggerSosAlertInput = z.infer<typeof TriggerSosAlertSchema>;

export const PostBoardingDiarySchema = z.object({
  mediaUrl: z.string().default('/uploads/boarding-diary/happy-playtime.mp4'),
  appetiteStatus: z.string().min(2).max(140),
  pottyStatus: z.string().min(2).max(140),
  moodStatus: z.string().min(2).max(140),
  staffCaption: z.string().max(350).optional().nullable(),
});

export type PostBoardingDiaryInput = z.infer<typeof PostBoardingDiarySchema>;

export const RemoteCageTreatSchema = z.object({
  treatName: z.string().min(2).max(120),
  priceVnd: z.number().int().min(5000).max(500000),
  lovingMessage: z.string().max(200).optional(),
});

// ============================================================================
// RESPONSE DTOS FOR VET DOSSIER, SOS & PET HOTEL
// ============================================================================

export interface MedicationDoseSlotDto {
  prescriptionItemId: string;
  medicineName: string;
  dosageInstruction: string;
  scheduledDate: string;
  scheduledTime: string;
  isCompleted: boolean;
  completedByName: string | null;
  completedAt: string | null;
}

export interface MedicalRecordCardDto {
  id: string;
  petId: string;
  petName: string;
  vetName: string;
  visitDate: string;
  weightAtVisitKg: number | null;
  temperatureC: number | null;
  symptoms: string;
  diagnosis: string;
  treatmentNotes: string | null;
  attachmentUrls: string[];
  nextFollowUpDate: string | null;
  generalAdvice: string | null;
  recommendedProductIds: string[];
  todayDoseSchedule: MedicationDoseSlotDto[];
  followUpCheck: {
    id: string;
    dueAt: string;
    promptQuestion: string;
    ownerReplyNote: string | null;
    ownerPhotoUrls: string[];
    vetFeedbackNote: string | null;
    repliedAt: string | null;
  } | null;
}

export interface SosAlertCardDto {
  id: string;
  branchId: string;
  branchName: string;
  customerName: string;
  customerPhone: string;
  petId: string;
  petName: string;
  petSpecies: PetSpecies;
  petBreed: string;
  petWeightKg: number;
  criticalAllergies: string[];
  emergencyType: string;
  symptomSummary: string;
  etaMinutes: number | null;
  status: SosAlertStatus;
  acknowledgedAt: string | null;
  createdAt: string;
}

export interface BoardingDiaryItemDto {
  id: string;
  diaryDate: string;
  mediaUrl: string;
  appetiteStatus: string;
  pottyStatus: string;
  moodStatus: string;
  staffCaption: string | null;
}

export interface BoardingSessionCardDto {
  appointmentId: string;
  bookingCode: string;
  cageCode: string;
  branchName: string;
  petId: string;
  petName: string;
  petSpecies: PetSpecies;
  petBreed: string;
  ownerName: string;
  checkInDate: string;
  checkOutDate: string;
  diaries: BoardingDiaryItemDto[];
  remoteTreatsSent: { treatName: string; priceVnd: number; sentAt: string }[];
}
