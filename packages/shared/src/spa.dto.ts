import { z } from 'zod';
import {
  AppointmentStatus,
  CoatLength,
  PetSpecies,
  PreCheckFlag,
  ServiceCategory,
  SpaStage,
} from './enums';
import { PetInternalNoteDto } from './dto';

// ============================================================================
// PRE-SPA 30S CHECK-IN METADATA
// ============================================================================

export const PRECHECK_FLAG_META: Record<
  PreCheckFlag,
  { labelVi: string; emoji: string; suggestsVetReferral: boolean }
> = {
  [PreCheckFlag.NORMAL_HEALTHY]: {
    labelVi: 'Da & lông khỏe mạnh bình thường',
    emoji: '💚',
    suggestsVetReferral: false,
  },
  [PreCheckFlag.MATTED_FUR]: {
    labelVi: 'Lông bị rối / vón cục (cần gỡ rối nhẹ nhàng)',
    emoji: '🧶',
    suggestsVetReferral: false,
  },
  [PreCheckFlag.OLD_SCRATCH]: {
    labelVi: 'Có vết trầy / xước da cũ trước khi tắm',
    emoji: '🩹',
    suggestsVetReferral: false,
  },
  [PreCheckFlag.FLEAS_TICKS]: {
    labelVi: 'Phát hiện ve / bọ chét trên da lông',
    emoji: '🪲',
    suggestsVetReferral: true,
  },
  [PreCheckFlag.EAR_INFECTION_SUSPECTED]: {
    labelVi: 'Tai nhiều ráy nâu / đỏ — nghi viêm tai',
    emoji: '👂',
    suggestsVetReferral: true,
  },
  [PreCheckFlag.SKIN_FUNGUS_SUSPECTED]: {
    labelVi: 'Mảng da đỏ rụng lông — nghi nấm / viêm da',
    emoji: '🩺',
    suggestsVetReferral: true,
  },
  [PreCheckFlag.ANXIOUS_TEMPERAMENT]: {
    labelVi: 'Bé hơi hồi hộp / căng thẳng, cần vỗ về chậm rãi',
    emoji: '💗',
    suggestsVetReferral: false,
  },
};

// ============================================================================
// PRICING & DURATION ENGINE BY SPECIES + WEIGHT + COAT LENGTH
// ============================================================================

export interface ServicePriceTierDto {
  id: string;
  species: PetSpecies;
  minWeightKg: number;
  maxWeightKg: number;
  coatLength?: CoatLength | null;
  priceVnd: number;
  durationMin: number;
}

export interface SpaServiceCatalogDto {
  id: string;
  code: string;
  name: string;
  category: ServiceCategory;
  description: string | null;
  basePriceVnd: number;
  baseDurationMin: number;
  iconEmoji: string;
  priceTiers: ServicePriceTierDto[];
}

export interface GroomingStyleDto {
  id: string;
  code: string;
  name: string;
  species: PetSpecies;
  recommendedBreeds: string[];
  imageUrl: string;
  bladeFormulaSummary: string;
  description: string | null;
}

export interface SpaQuoteResultDto {
  matchedBracketLabel: string;
  coatAdjustmentNote: string | null;
  quotedPriceVnd: number;
  estimatedDurationMin: number;
}

/**
 * Tự động tính giá & số phút chiếm bồn theo Loài + Cân nặng + Độ dài lông
 */
export function computeSpaQuoteForPet(params: {
  species: PetSpecies;
  weightKg: number;
  coatLength: CoatLength;
  service: Pick<SpaServiceCatalogDto, 'basePriceVnd' | 'baseDurationMin' | 'priceTiers'>;
}): SpaQuoteResultDto {
  const exactCoatTier = params.service.priceTiers.find(
    (t) =>
      t.species === params.species &&
      params.weightKg >= t.minWeightKg &&
      params.weightKg <= t.maxWeightKg &&
      t.coatLength === params.coatLength,
  );

  const weightTier =
    exactCoatTier ||
    params.service.priceTiers.find(
      (t) =>
        t.species === params.species &&
        params.weightKg >= t.minWeightKg &&
        params.weightKg <= t.maxWeightKg &&
        !t.coatLength,
    );

  let priceVnd = weightTier ? weightTier.priceVnd : params.service.basePriceVnd;
  let durationMin = weightTier ? weightTier.durationMin : params.service.baseDurationMin;
  let coatAdjustmentNote: string | null = null;

  // Phụ thu chăm sóc sấy chải chuyên sâu cho bé lông dài hoặc lông 2 lớp dày (Alaska, Samoyed, Corgi, Poodle lông dày)
  if (
    !exactCoatTier &&
    (params.coatLength === CoatLength.LONG || params.coatLength === CoatLength.DOUBLE_COAT)
  ) {
    const extraFee = Math.round((priceVnd * 0.1) / 5000) * 5000;
    priceVnd += extraFee;
    durationMin += 15;
    coatAdjustmentNote =
      params.coatLength === CoatLength.DOUBLE_COAT
        ? 'Lông 2 lớp dày (+15 phút sấy chải bung lông & +10%)'
        : 'Lông dài (+15 phút sấy dưỡng mượt & +10%)';
  }

  const matchedBracketLabel = weightTier
    ? `Mức ${weightTier.minWeightKg}–${weightTier.maxWeightKg}kg`
    : 'Mức tiêu chuẩn';

  return {
    matchedBracketLabel,
    coatAdjustmentNote,
    quotedPriceVnd: priceVnd,
    estimatedDurationMin: durationMin,
  };
}

// ============================================================================
// SLOT AVAILABILITY & SPA BOOKING SCHEMAS
// ============================================================================

export interface AvailableTimeSlotDto {
  startTimeIso: string;
  timeLabel: string; // VD: "09:30"
  endTimeLabel: string; // VD: "11:45"
  remainingCapacity: number;
  isHappyHour: boolean;
  happyHourDiscountPercent: number;
  originalPriceVnd: number;
  finalPriceVnd: number;
}

export const CreateSpaBookingSchema = z.object({
  branchId: z.string().min(1, 'Vui lòng chọn cơ sở Spa'),
  petId: z.string().min(1, 'Vui lòng chọn bé thú cưng'),
  serviceId: z.string().min(1, 'Vui lòng chọn gói dịch vụ Spa'),
  scheduledAt: z.string().datetime('Thời gian đặt lịch không hợp lệ'),
  assignedStaffUserId: z.string().optional().nullable(),
  groomingStyleId: z.string().optional().nullable(),
  useSavedFormula: z.boolean().default(false),
  customerNote: z.string().max(300).optional().nullable(),
});

export type CreateSpaBookingInput = z.infer<typeof CreateSpaBookingSchema>;

export const RescheduleBookingSchema = z.object({
  scheduledAt: z.string().datetime('Thời gian đổi lịch không hợp lệ'),
  assignedStaffUserId: z.string().optional().nullable(),
});

export const CancelBookingSchema = z.object({
  reason: z.string().min(2, 'Vui lòng nhập lý do hủy lịch').max(250),
});

export const SubmitSpaPreCheckSchema = z.object({
  flags: z.array(z.nativeEnum(PreCheckFlag)).min(1, 'Vui lòng chọn ít nhất 1 trạng thái da/lông'),
  photoUrls: z.array(z.string()).default([]),
  staffNote: z.string().max(400).optional().nullable(),
  referToVet: z.boolean().default(false),
});

export type SubmitSpaPreCheckInput = z.infer<typeof SubmitSpaPreCheckSchema>;

export const AdvanceSpaStageSchema = z.object({
  stage: z.nativeEnum(SpaStage),
  note: z.string().max(300).optional().nullable(),
  beforeImageUrl: z.string().optional().nullable(),
  afterImageUrl: z.string().optional().nullable(),
});

export type AdvanceSpaStageInput = z.infer<typeof AdvanceSpaStageSchema>;

export const SaveGroomingFormulaSchema = z.object({
  preferredStyleId: z.string().optional().nullable(),
  backBladeMm: z.string().max(120).optional().nullable(),
  bellyBladeMm: z.string().max(120).optional().nullable(),
  legsScissorNote: z.string().max(160).optional().nullable(),
  faceTailNote: z.string().max(160).optional().nullable(),
  preferredScent: z.string().max(100).optional().nullable(),
});

export type SaveGroomingFormulaInput = z.infer<typeof SaveGroomingFormulaSchema>;

export const IssueSpaReportCardSchema = z.object({
  bathCooperationStars: z.number().int().min(1).max(5).default(5),
  dryerBraveryStars: z.number().int().min(1).max(5).default(5),
  scentUsed: z.string().min(2).max(100).default('Đào sữa ngọt ngào (Peach Milk)'),
  groomerSweetNote: z
    .string()
    .min(3, 'Vui lòng viết đôi lời nhắn đáng yêu gửi Ba Mẹ bé')
    .max(400),
});

export type IssueSpaReportCardInput = z.infer<typeof IssueSpaReportCardSchema>;

// ============================================================================
// FULL SPA APPOINTMENT TRACKER DTO (USED BY CALENDAR, KANBAN & MOBILE TRACKER)
// ============================================================================

export interface SpaPreCheckDto {
  id: string;
  flags: PreCheckFlag[];
  photoUrls: string[];
  staffNote: string | null;
  referToVet: boolean;
  customerConfirmedAt: string | null;
  createdAt: string;
}

export interface SpaTrackingStepDto {
  stage: SpaStage;
  note: string | null;
  beforeImageUrl: string | null;
  afterImageUrl: string | null;
  completedAt: string;
}

export interface SpaReportCardDto {
  id: string;
  bathCooperationStars: number;
  dryerBraveryStars: number;
  scentUsed: string;
  groomerSweetNote: string;
  roseStampUnlocked: boolean;
  sharedAt: string | null;
  createdAt: string;
}

export interface SavedGroomingFormulaDto {
  preferredStyleName: string | null;
  backBladeMm: string | null;
  bellyBladeMm: string | null;
  legsScissorNote: string | null;
  faceTailNote: string | null;
  preferredScent: string | null;
  updatedByStaffName: string | null;
}

export interface SpaAppointmentCardDto {
  id: string;
  bookingCode: string;
  branchId: string;
  branchName: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  petId: string;
  petName: string;
  petSpecies: PetSpecies;
  petBreed: string;
  petWeightKg: number;
  petCoatLength: CoatLength;
  serviceId: string;
  serviceName: string;
  serviceEmoji: string;
  assignedStaffUserId: string | null;
  assignedStaffName: string | null;
  groomingStyleName: string | null;
  scheduledAt: string;
  estimatedEndAt: string;
  estimatedDurationMin: number;
  status: AppointmentStatus;
  currentSpaStage: SpaStage | null;
  originalPriceVnd: number;
  happyHourDiscountVnd: number;
  finalPriceVnd: number;
  customerNote: string | null;
  beforeImageUrl: string | null;
  afterImageUrl: string | null;
  preCheck: SpaPreCheckDto | null;
  trackingSteps: SpaTrackingStepDto[];
  spaReportCard: SpaReportCardDto | null;
  savedFormula: SavedGroomingFormulaDto | null;
  /**
   * Ẩn tuyệt đối với CUSTOMER theo Quy tắc Bảo mật 4.1.5
   */
  petInternalNotes?: PetInternalNoteDto[];
}
