import {
  BoardingSessionCardDto,
  CreateMedicalRecordInput,
  MedicalRecordCardDto,
  PetSpecies,
  PostBoardingDiaryInput,
  SosAlertCardDto,
  SosAlertStatus,
} from '@pawfect/shared';
import { getStoredAccessToken } from './api-client';
import { fetchLiveCenterSnapshot, getEffectiveAdminBranchFilter } from './live-admin-sync';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
const todayStr = new Date().toISOString().slice(0, 10);

export const FALLBACK_SOS_ALERTS: SosAlertCardDto[] = [
  {
    id: 'sos-mochi-1',
    branchId: 'br-q1',
    branchName: 'Pawfect Care Quận 1 — Phòng Cấp Cứu Số 1',
    customerName: 'Phạm Thảo Vy (Mẹ Mochi)',
    customerPhone: '0912345678',
    petId: 'pet-mochi',
    petName: 'Mochi',
    petSpecies: PetSpecies.DOG,
    petBreed: 'Toy Poodle',
    petWeightKg: 3.8,
    criticalAllergies: ['Thịt gà (SEVERE)'],
    emergencyType: 'Nghi ăn nhầm socola đen',
    symptomSummary: 'Bé lỡ cắn 1 miếng bánh brownie socola cách đây 15 phút, đang hơi bồn chồn thở nhanh.',
    etaMinutes: 8,
    status: SosAlertStatus.INCOMING,
    acknowledgedAt: null,
    createdAt: new Date().toISOString(),
  },
];

export const FALLBACK_MEDICAL_RECORDS: MedicalRecordCardDto[] = [
  {
    id: 'med-mochi-1',
    petId: 'pet-mochi',
    petName: 'Mochi (Toy Poodle • 3.8kg)',
    vetName: 'BS. Đỗ Hoàng Nam',
    visitDate: new Date(Date.now() - 3 * 24 * 3600_000).toISOString(),
    weightAtVisitKg: 3.8,
    temperatureC: 38.6,
    symptoms: 'Ngứa tai trái và mẩn đỏ nhẹ vùng bụng sau khi ăn thử bánh thưởng lạ.',
    diagnosis: 'Viêm da kích ứng dị ứng thực phẩm nhẹ (Food Allergy Dermatitis)',
    treatmentNotes: 'Vệ sinh tai dung dịch kháng khuẩn êm dịu, uống thuốc giảm ngứa 5 ngày & đổi sang hạt thủy phân.',
    attachmentUrls: [],
    nextFollowUpDate: new Date(Date.now() + 7 * 24 * 3600_000).toISOString(),
    generalAdvice: 'Tuyệt đối tránh mọi loại hạt/pate có thành phần thịt gà hoặc mỡ gà.',
    recommendedProductIds: ['VET-DOG-DERMA-15KG', 'FD-DOG-SALMON-2KG'],
    todayDoseSchedule: [
      {
        prescriptionItemId: 'pi-1',
        medicineName: 'Apoquel 3.6mg (Giảm ngứa dị ứng da)',
        dosageInstruction: '1/2 viên nén sau bữa ăn',
        scheduledDate: todayStr,
        scheduledTime: '08:00',
        isCompleted: true,
        completedByName: 'Ba Gia Bảo',
        completedAt: `${todayStr}T08:05:00.000Z`,
      },
      {
        prescriptionItemId: 'pi-1',
        medicineName: 'Apoquel 3.6mg (Giảm ngứa dị ứng da)',
        dosageInstruction: '1/2 viên nén sau bữa ăn',
        scheduledDate: todayStr,
        scheduledTime: '20:00',
        isCompleted: false,
        completedByName: null,
        completedAt: null,
      },
    ],
    followUpCheck: {
      id: 'fu-1',
      dueAt: new Date().toISOString(),
      promptQuestion:
        'Sau 3 ngày uống thuốc, vùng da bụng của bé Mochi hôm nay đã hết đỏ ngứa chưa ạ?',
      ownerReplyNote: 'Dạ vùng bụng bé hết đỏ hẳn rồi Bác sĩ Nam ơi! Bé ngủ ngon không còn gãi tai nữa ạ.',
      ownerPhotoUrls: ['belly-healed-day3.jpg'],
      vetFeedbackNote: null,
      repliedAt: new Date().toISOString(),
    },
  },
];

export const FALLBACK_BOARDING_SESSIONS: BoardingSessionCardDto[] = [
  {
    appointmentId: 'hotel-bo-1',
    bookingCode: 'HTL-BO-88',
    cageCode: 'VIP-02',
    branchName: 'Pawfect Care Thảo Điền — Pet Hotel',
    petId: 'pet-bo',
    petName: 'Bơ',
    petSpecies: PetSpecies.CAT,
    petBreed: 'Anh Lông Ngắn',
    ownerName: 'Phạm Thảo Vy (Gia đình Mochi & Bơ)',
    checkInDate: new Date(Date.now() - 24 * 3600_000).toISOString(),
    checkOutDate: new Date(Date.now() + 2 * 24 * 3600_000).toISOString(),
    diaries: [
      {
        id: 'diary-1',
        diaryDate: new Date().toISOString(),
        mediaUrl: '/uploads/boarding-diary/bo-playing-feather.mp4',
        appetiteStatus: 'Ăn sạch bát hạt cá hồi & liếm hết nước sốt pate',
        pottyStatus: 'Đi vệ sinh trong thau cát đậu nành bình thường',
        moodStatus: 'Rất thư giãn, vươn vai phơi nắng & chơi cần câu lông vũ',
        staffCaption: 'Trưa nay Bơ nằm phơi bụng ngủ ngon lành trong phòng máy lạnh 26 độ luôn ạ!',
      },
    ],
    remoteTreatsSent: [
      {
        treatName: '1 Thanh Súp Thưởng CIAO Cá Ngừ & Sò Điệp',
        priceVnd: 15000,
        sentAt: new Date().toISOString(),
      },
    ],
  },
];

export async function fetchActiveSosAlerts(): Promise<SosAlertCardDto[]> {
  const snap = await fetchLiveCenterSnapshot();
  if (snap) {
    return snap.sosAlerts;
  }
  const branch = getEffectiveAdminBranchFilter();
  return branch && branch !== 'ALL'
    ? FALLBACK_SOS_ALERTS.filter((s) => s.branchId === branch)
    : FALLBACK_SOS_ALERTS;
}

export async function fetchLiveMedicalRecords(): Promise<MedicalRecordCardDto[]> {
  const snap = await fetchLiveCenterSnapshot();
  if (snap) {
    return snap.medicalRecords;
  }
  return FALLBACK_MEDICAL_RECORDS;
}

export async function acknowledgeSosApi(sosId: string, status: SosAlertStatus): Promise<void> {
  const token = getStoredAccessToken();
  try {
    await fetch(`${API_BASE}/live/sos/${sosId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ status }),
    });
  } catch {
    // fallback
  }
}

export async function createVetMedicalRecordApi(input: CreateMedicalRecordInput): Promise<void> {
  const token = getStoredAccessToken();
  try {
    const firstItem = input.prescriptionItems[0];
    await fetch(`${API_BASE}/live/medical-records`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        petId: input.petId,
        weightAtVisitKg: input.weightAtVisitKg,
        temperatureC: input.temperatureC || 38.5,
        symptoms: input.symptoms,
        diagnosis: input.diagnosis,
        recommendedProductIds: input.recommendedProductIds || [],
        medicineName: firstItem?.medicineName || 'Apoquel 3.6mg',
        dosageInstruction: firstItem?.dosageInstruction || '1/2 viên sau ăn',
      }),
    });
  } catch {
    // fallback
  }
}

export async function sendVetFollowUpFeedbackApi(
  followUpId: string,
  vetFeedbackNote: string,
): Promise<void> {
  const token = getStoredAccessToken();
  try {
    await fetch(`${API_BASE}/live/follow-up/reply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ followUpId, note: vetFeedbackNote }),
    });
  } catch {
    // fallback
  }
}

export async function fetchHotelSessions(): Promise<BoardingSessionCardDto[]> {
  const snap = await fetchLiveCenterSnapshot();
  if (snap) {
    return snap.hotelSessions;
  }
  return FALLBACK_BOARDING_SESSIONS;
}

export async function postHotelDiaryApi(
  appointmentId: string,
  input: PostBoardingDiaryInput,
): Promise<void> {
  const token = getStoredAccessToken();
  try {
    await fetch(`${API_BASE}/live/hotel/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        appointmentId,
        appetiteStatus: input.appetiteStatus,
        pottyStatus: input.pottyStatus,
        moodStatus: input.moodStatus,
        staffCaption: input.staffCaption,
      }),
    });
  } catch {
    // fallback
  }
}
