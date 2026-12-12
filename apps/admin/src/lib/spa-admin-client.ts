import {
  AppointmentStatus,
  CoatLength,
  IssueSpaReportCardInput,
  PetSpecies,
  PreCheckFlag,
  SaveGroomingFormulaInput,
  SpaAppointmentCardDto,
  SpaStage,
  SubmitSpaPreCheckInput,
} from '@pawfect/shared';
import { getStoredAccessToken } from './api-client';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const todayStr = new Date().toISOString().slice(0, 10);

export const FALLBACK_SPA_APPOINTMENTS: SpaAppointmentCardDto[] = [
  {
    id: 'appt-mochi-1',
    bookingCode: 'SPA-MOCHI-01',
    branchId: 'br-q1',
    branchName: 'Pawfect Care Quận 1',
    customerId: 'cust-1',
    customerName: 'Phạm Thảo Vy (Mẹ Mochi)',
    customerPhone: '0912345678',
    petId: 'pet-mochi',
    petName: 'Mochi',
    petSpecies: PetSpecies.DOG,
    petBreed: 'Toy Poodle',
    petWeightKg: 3.8,
    petCoatLength: CoatLength.LONG,
    serviceId: 'srv-full',
    serviceName: 'Trọn Gói Tắm Dưỡng & Cắt Tỉa Tạo Kiểu Hàn Quốc',
    serviceEmoji: '✂️',
    assignedStaffUserId: 'st-3',
    assignedStaffName: 'Lê Ngọc Mai (Master Groomer)',
    groomingStyleName: 'Teddy Bear Mặt Gấu Bông Tròn',
    scheduledAt: `${todayStr}T09:30:00.000Z`,
    estimatedEndAt: `${todayStr}T11:45:00.000Z`,
    estimatedDurationMin: 135,
    status: AppointmentStatus.IN_PROGRESS,
    currentSpaStage: SpaStage.BATHING,
    originalPriceVnd: 385000,
    happyHourDiscountVnd: 58000,
    finalPriceVnd: 327000,
    customerNote: 'Nhờ cô Mai xịt mùi Đào sữa nhẹ nhàng cho bé nhé ạ!',
    beforeImageUrl: 'before-fluffy-mochi',
    afterImageUrl: 'after-teddy-mochi',
    preCheck: {
      id: 'pc-1',
      flags: [PreCheckFlag.NORMAL_HEALTHY, PreCheckFlag.MATTED_FUR],
      photoUrls: [],
      staffNote: 'Lông sau tai hơi rối nhẹ, da hồng hào khỏe mạnh không ve rận.',
      referToVet: false,
      customerConfirmedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    },
    trackingSteps: [
      {
        stage: SpaStage.CHECKED_IN,
        note: 'Đã kiểm tra da lông 30s an toàn',
        beforeImageUrl: null,
        afterImageUrl: null,
        completedAt: new Date().toISOString(),
      },
      {
        stage: SpaStage.BATHING,
        note: 'Đang massage bọt yến mạch ấm áp~',
        beforeImageUrl: null,
        afterImageUrl: null,
        completedAt: new Date().toISOString(),
      },
    ],
    spaReportCard: null,
    savedFormula: {
      preferredStyleName: 'Teddy Bear Mặt Gấu Bông Tròn',
      backBladeMm: 'Lưỡi 6mm chừa độ phồng',
      bellyBladeMm: 'Vệ sinh gọn 3mm',
      legsScissorNote: 'Cắt kéo tay ống chuông bo tròn bàn chân',
      faceTailNote: 'Mặt Teddy tròn má phính, đuôi cục bông',
      preferredScent: 'Đào sữa ngọt ngào (Peach Milk)',
      updatedByStaffName: 'Lê Ngọc Mai (Master Groomer)',
    },
    petInternalNotes: [
      {
        id: 'in-1',
        warningTag: 'Sợ tiếng máy sấy mạnh',
        content: 'Bật máy sấy nấc nhẹ nhất ở vùng đầu và đeo chụp tai chống ồn thì Mochi nằm rất ngoan!',
        isPinned: true,
        authorName: 'Lê Ngọc Mai',
        createdAt: new Date().toISOString(),
      },
    ],
  },
  {
    id: 'appt-bo-2',
    bookingCode: 'SPA-BO-02',
    branchId: 'br-q1',
    branchName: 'Pawfect Care Quận 1',
    customerId: 'cust-1',
    customerName: 'Phạm Thảo Vy (Mẹ Bơ)',
    customerPhone: '0912345678',
    petId: 'pet-bo',
    petName: 'Bơ',
    petSpecies: PetSpecies.CAT,
    petBreed: 'Anh Lông Ngắn',
    petWeightKg: 4.6,
    petCoatLength: CoatLength.SHORT,
    serviceId: 'srv-bath',
    serviceName: 'Tắm Thảo Dược & Vệ Sinh 8 Bước Toàn Diện',
    serviceEmoji: '🫧',
    assignedStaffUserId: 'st-3',
    assignedStaffName: 'Lê Ngọc Mai (Master Groomer)',
    groomingStyleName: null,
    scheduledAt: `${todayStr}T14:00:00.000Z`,
    estimatedEndAt: `${todayStr}T15:00:00.000Z`,
    estimatedDurationMin: 60,
    status: AppointmentStatus.CONFIRMED,
    currentSpaStage: null,
    originalPriceVnd: 180000,
    happyHourDiscountVnd: 0,
    finalPriceVnd: 180000,
    customerNote: 'Bé mê gãi cằm lắm ạ',
    beforeImageUrl: null,
    afterImageUrl: null,
    preCheck: null,
    trackingSteps: [],
    spaReportCard: null,
    savedFormula: {
      preferredStyleName: null,
      backBladeMm: 'Không cạo, chỉ chải rụng lông chết',
      bellyBladeMm: null,
      legsScissorNote: 'Cắt dũa móng tròn',
      faceTailNote: 'Lau mắt & vệ sinh tai thảo dược',
      preferredScent: 'Phấn em bé dịu nhẹ',
      updatedByStaffName: 'Lê Ngọc Mai',
    },
    petInternalNotes: [
      {
        id: 'in-2',
        warningTag: 'Thích ăn súp Ciao lúc cắt móng',
        content: 'Đút 1 xíu súp Ciao là bé nằm im cho cắt móng cả 4 chân.',
        isPinned: true,
        authorName: 'Trần Khánh Linh',
        createdAt: new Date().toISOString(),
      },
    ],
  },
  {
    id: 'appt-gau-3',
    bookingCode: 'SPA-ALASKA-03',
    branchId: 'br-td',
    branchName: 'Pawfect Care Thảo Điền',
    customerId: 'cust-2',
    customerName: 'Anh Quốc Tuấn',
    customerPhone: '0988777666',
    petId: 'pet-gau',
    petName: 'Gấu Bắc Cực',
    petSpecies: PetSpecies.DOG,
    petBreed: 'Alaskan Malamute',
    petWeightKg: 32.5,
    petCoatLength: CoatLength.DOUBLE_COAT,
    serviceId: 'srv-full',
    serviceName: 'Trọn Gói Tắm Dưỡng & Chải Bung Lông Rụng 2 Lớp',
    serviceEmoji: '🐕',
    assignedStaffUserId: 'st-3',
    assignedStaffName: 'Lê Ngọc Mai (Master Groomer)',
    groomingStyleName: 'Chải Bung Lông Tuyết Mùa Hè',
    scheduledAt: `${todayStr}T15:30:00.000Z`,
    estimatedEndAt: `${todayStr}T19:15:00.000Z`,
    estimatedDurationMin: 225,
    status: AppointmentStatus.CHECKED_IN,
    currentSpaStage: SpaStage.DRYING_BRUSHING,
    originalPriceVnd: 935000,
    happyHourDiscountVnd: 0,
    finalPriceVnd: 935000,
    customerNote: 'Bé rụng lông lớp trong khá nhiều, nhờ tiệm chải kỹ giúp mình.',
    beforeImageUrl: null,
    afterImageUrl: null,
    preCheck: {
      id: 'pc-3',
      flags: [PreCheckFlag.MATTED_FUR, PreCheckFlag.EAR_INFECTION_SUSPECTED],
      photoUrls: [],
      staffNote: 'Lông bụng dày rụng nhiều, tai trái hơi đỏ nhiều ráy nâu — đã báo Bác sĩ Nam xem giúp.',
      referToVet: true,
      customerConfirmedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    },
    trackingSteps: [],
    spaReportCard: null,
    savedFormula: null,
    petInternalNotes: [
      {
        id: 'in-3',
        warningTag: 'Cún lớn 32.5kg — dùng bồn tắm đôi thấp',
        content: 'Bé rất hiền nhưng to nặng, bố trí bồn tắm bước lên tự động không cần bế.',
        isPinned: true,
        authorName: 'Lê Ngọc Mai',
        createdAt: new Date().toISOString(),
      },
    ],
  },
];

export async function fetchAdminSpaAppointments(filters?: {
  branchId?: string;
  assignedStaffUserId?: string;
}): Promise<SpaAppointmentCardDto[]> {
  const token = getStoredAccessToken();
  try {
    const params = new URLSearchParams();
    if (filters?.branchId) params.set('branchId', filters.branchId);
    if (filters?.assignedStaffUserId)
      params.set('assignedStaffUserId', filters.assignedStaffUserId);
    const res = await fetch(`${API_BASE}/spa/appointments?${params.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (res.ok) {
      const list = (await res.json()) as SpaAppointmentCardDto[];
      if (list.length > 0) return list;
    }
  } catch {
    // fallback
  }

  return FALLBACK_SPA_APPOINTMENTS.filter((a) => {
    if (filters?.branchId && a.branchId !== filters.branchId) return false;
    return true;
  });
}

export async function rescheduleSpaAppointmentApi(
  appointmentId: string,
  scheduledAt: string,
  assignedStaffUserId?: string | null,
): Promise<SpaAppointmentCardDto | null> {
  const token = getStoredAccessToken();
  try {
    const res = await fetch(`${API_BASE}/spa/appointments/${appointmentId}/reschedule`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ scheduledAt, assignedStaffUserId }),
    });
    if (res.ok) return (await res.json()) as SpaAppointmentCardDto;
  } catch {
    // fallback handled in UI state
  }
  return null;
}

export async function submitSpaPreCheckApi(
  appointmentId: string,
  input: SubmitSpaPreCheckInput,
): Promise<SpaAppointmentCardDto | null> {
  const token = getStoredAccessToken();
  try {
    const res = await fetch(`${API_BASE}/spa/appointments/${appointmentId}/pre-check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(input),
    });
    if (res.ok) return (await res.json()) as SpaAppointmentCardDto;
  } catch {
    // fallback
  }
  return null;
}

export async function advanceSpaStageApi(
  appointmentId: string,
  stage: SpaStage,
  note?: string,
  beforeImageUrl?: string,
  afterImageUrl?: string,
): Promise<SpaAppointmentCardDto | null> {
  const token = getStoredAccessToken();
  try {
    const res = await fetch(`${API_BASE}/spa/appointments/${appointmentId}/stage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ stage, note, beforeImageUrl, afterImageUrl }),
    });
    if (res.ok) return (await res.json()) as SpaAppointmentCardDto;
  } catch {
    // fallback
  }
  return null;
}

export async function savePetFormulaApi(petId: string, input: SaveGroomingFormulaInput) {
  const token = getStoredAccessToken();
  try {
    await fetch(`${API_BASE}/spa/pets/${petId}/formula`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(input),
    });
  } catch {
    // fallback
  }
}

export async function issueSpaReportCardApi(
  appointmentId: string,
  input: IssueSpaReportCardInput,
): Promise<SpaAppointmentCardDto | null> {
  const token = getStoredAccessToken();
  try {
    const res = await fetch(`${API_BASE}/spa/appointments/${appointmentId}/report-card`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(input),
    });
    if (res.ok) return (await res.json()) as SpaAppointmentCardDto;
  } catch {
    // fallback
  }
  return null;
}
