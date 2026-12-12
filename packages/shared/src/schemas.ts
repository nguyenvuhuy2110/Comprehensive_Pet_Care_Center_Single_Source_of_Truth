import { z } from 'zod';
import { CoatLength, PetGender, PetSpecies } from './enums';
import { PAWFECT_THEME } from './theme';

export const CreatePetProfileSchema = z.object({
  name: z.string().min(1, 'Vui lòng nhập tên gọi đáng yêu của bé').max(50),
  species: z.nativeEnum(PetSpecies),
  breed: z.string().min(1, 'Vui lòng chọn hoặc nhập giống của bé').max(80),
  gender: z.nativeEnum(PetGender).default(PetGender.UNKNOWN),
  birthDate: z.string().datetime().optional().nullable(),
  weightKg: z.number().positive('Cân nặng của bé phải lớn hơn 0 kg').max(120),
  coatLength: z.nativeEnum(CoatLength).default(CoatLength.SHORT),
  isNeutered: z.boolean().default(false),
  personalityTags: z.array(z.string()).default([]),
});

export type CreatePetProfileInput = z.infer<typeof CreatePetProfileSchema>;

export interface HealthCheckResponse {
  status: 'ok';
  service: string;
  version: string;
  timestamp: string;
  mascotMood: 'AWAKE_PLAYFUL' | 'SLEEPING_COZY';
  themeName: string;
}

/**
 * Kiểm tra xem linh vật ở Trang chủ đang thức vẫy chào hay cuộn tròn ngủ gật (21:00 -> 06:00)
 */
export function isMascotSleepingHour(hour24: number): boolean {
  const { mascotSleepStartHour, mascotWakeHour } = PAWFECT_THEME.motion;
  return hour24 >= mascotSleepStartHour || hour24 < mascotWakeHour;
}

/**
 * Ước tính khẩu phần hạt mỗi ngày (gram) và ngày sắp hết bao hạt (Smart Pantry)
 */
export function calculateSmartPantryForecast(params: {
  packageWeightGrams: number;
  petWeightKg: number;
  dailyGramPerKg: number;
  purchasedAt?: Date;
}): {
  dailyConsumptionGrams: number;
  estimatedTotalDays: number;
  estimatedRunOutDate: Date;
} {
  const start = params.purchasedAt ? new Date(params.purchasedAt) : new Date();
  const dailyConsumptionGrams = Math.max(15, Math.round(params.petWeightKg * params.dailyGramPerKg));
  const estimatedTotalDays = Math.max(
    1,
    Math.floor(params.packageWeightGrams / dailyConsumptionGrams),
  );
  const estimatedRunOutDate = new Date(start);
  estimatedRunOutDate.setDate(estimatedRunOutDate.getDate() + estimatedTotalDays);

  return {
    dailyConsumptionGrams,
    estimatedTotalDays,
    estimatedRunOutDate,
  };
}
