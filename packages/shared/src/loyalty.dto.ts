import { z } from 'zod';
import { MembershipTier, PetSpecies, ServiceCategory } from './enums';

// ============================================================================
// MEMBERSHIP TIER ENGINE (MEMBER -> SILVER -> GOLD -> DIAMOND)
// ============================================================================

export interface MembershipTierMeta {
  tier: MembershipTier;
  titleVi: string;
  minCoinsThreshold: number;
  badgeEmoji: string;
  perksSummaryVi: string;
  pastelBgHex: string;
}

export const MEMBERSHIP_TIERS_CATALOG: MembershipTierMeta[] = [
  {
    tier: MembershipTier.MEMBER,
    titleVi: 'Thành Viên Đệm Chân Hồng',
    minCoinsThreshold: 0,
    badgeEmoji: '🐾',
    perksSummaryVi: 'Tích 1 Paw Coin mỗi 10k chi tiêu & nhắc lịch sức khỏe trọn đời',
    pastelBgHex: '#FFEAE5',
  },
  {
    tier: MembershipTier.SILVER,
    titleVi: 'Hạng Bạc Bọt Xà Phòng',
    minCoinsThreshold: 100,
    badgeEmoji: '🫧',
    perksSummaryVi: 'Miễn phí xịt nước hoa Spa cao cấp & ưu tiên đặt lịch cuối tuần',
    pastelBgHex: '#E4F7F4',
  },
  {
    tier: MembershipTier.GOLD,
    titleVi: 'Hạng Vàng Bánh Quy Bơ',
    minCoinsThreshold: 300,
    badgeEmoji: '🌟',
    perksSummaryVi: 'Tặng sục bồn sữa thảo dược + mở khóa khung Vương Miện Boss VIP',
    pastelBgHex: '#FFF5D6',
  },
  {
    tier: MembershipTier.DIAMOND,
    titleVi: 'Hạng Kim Cương Boss Hoàng Gia',
    minCoinsThreshold: 700,
    badgeEmoji: '💎',
    perksSummaryVi: 'Giảm thêm 5% mọi đơn hàng, miễn phí Pet Taxi nội thành < 5km & quà sinh nhật VIP',
    pastelBgHex: '#F3ECFF',
  },
];

export function evaluateMembershipTierByCoins(pawCoins: number): MembershipTierMeta {
  const sorted = [...MEMBERSHIP_TIERS_CATALOG].sort(
    (a, b) => b.minCoinsThreshold - a.minCoinsThreshold,
  );
  return sorted.find((t) => pawCoins >= t.minCoinsThreshold) || MEMBERSHIP_TIERS_CATALOG[0];
}

// ============================================================================
// COMBO PASS (SỔ TẮM ĐÓNG DẤU CHÂN QR), HAPPY HOUR & VOUCHER SCHEMAS
// ============================================================================

export const UpsertComboPackageSchema = z.object({
  code: z.string().min(3).max(40),
  name: z.string().min(3).max(160),
  serviceId: z.string().min(1),
  paidSessions: z.number().int().min(2).max(50),
  bonusSessions: z.number().int().min(0).max(20).default(2),
  priceVnd: z.number().int().min(100000),
  validityDays: z.number().int().min(30).max(730).default(365),
  description: z.string().max(400).optional().nullable(),
});

export type UpsertComboPackageInput = z.infer<typeof UpsertComboPackageSchema>;

export const PurchaseComboPassSchema = z.object({
  comboPackageId: z.string().min(1),
  petId: z.string().optional().nullable(),
});

export const RedeemComboStampQrSchema = z.object({
  passQrCode: z.string().min(4, 'Mã QR Sổ tắm không hợp lệ'),
  appointmentId: z.string().optional().nullable(),
  branchId: z.string().optional().nullable(),
});

export const UpsertHappyHourRuleSchema = z.object({
  id: z.string().optional(),
  branchId: z.string().optional().nullable(),
  name: z.string().min(3).max(140),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  discountPercent: z.number().int().min(5).max(60),
  appliesToCategories: z.array(z.nativeEnum(ServiceCategory)).min(1),
  isActive: z.boolean().default(true),
});

export type UpsertHappyHourRuleInput = z.infer<typeof UpsertHappyHourRuleSchema>;

export const UpsertVoucherSchema = z.object({
  code: z.string().min(3).max(30),
  title: z.string().min(3).max(150),
  discountPercent: z.number().int().min(1).max(100).optional().nullable(),
  discountAmountVnd: z.number().int().min(5000).optional().nullable(),
  minOrderVnd: z.number().int().min(0).default(0),
  coinCost: z.number().int().min(0).default(50),
  validDays: z.number().int().min(1).max(365).default(60),
});

export type UpsertVoucherInput = z.infer<typeof UpsertVoucherSchema>;

export const RedeemPawCoinsRewardSchema = z.object({
  rewardType: z.enum(['VOUCHER', 'AVATAR_BADGE']),
  targetCode: z.string().min(2),
  petId: z.string().optional().nullable(),
});

export const EquipAvatarBadgeSchema = z.object({
  petId: z.string().min(1),
  badgeCode: z.string().min(2),
});

// ============================================================================
// RESPONSE DTOS: STAMP CARDS, BADGES, BIRTHDAY BOX & "1 NĂM CỦA BOSS" WRAPPED
// ============================================================================

export interface ComboPackageCardDto {
  id: string;
  code: string;
  name: string;
  serviceId: string;
  serviceName: string;
  paidSessions: number;
  bonusSessions: number;
  totalSessions: number;
  priceVnd: number;
  validityDays: number;
  description: string | null;
}

export interface CustomerComboPassCardDto {
  id: string;
  passQrCode: string;
  comboName: string;
  serviceName: string;
  ownerName: string;
  petId: string | null;
  petName: string | null;
  totalSessions: number;
  usedSessions: number;
  remainingSessions: number;
  expiresAt: string;
  purchasedAt: string;
  familyCoOwnersAllowed: string[];
}

export interface AvatarBadgeItemDto {
  id: string;
  code: string;
  name: string;
  description: string;
  iconEmoji: string;
  coinCost: number;
  unlockCondition: string;
  isUnlocked: boolean;
  isEquipped: boolean;
}

export interface BirthdayBoxCardDto {
  id: string;
  petId: string;
  petName: string;
  petSpecies: PetSpecies;
  birthYear: number;
  boxTitle: string;
  giftItemsSummary: string;
  specialPriceVnd: number;
  freeBonusNote: string | null;
  isClaimed: boolean;
  expiresAt: string;
}

export interface GrowthMilestoneItemDto {
  id: string;
  dateIso: string;
  category: 'WEIGHT' | 'SPA_MAKEOVER' | 'BRAVE_VACCINE';
  titleVi: string;
  subtitleVi: string;
  emoji: string;
}

export interface PetAnnualWrappedDto {
  petId: string;
  petName: string;
  species: PetSpecies;
  breed: string;
  year: number;
  totalSpaVisits: number;
  startWeightKg: number;
  currentWeightKg: number;
  weightDeltaKg: number;
  vaccinesCompleted: number;
  totalKibbleKgChomped: number;
  favoriteSpaScent: string;
  bossTitleAwardVi: string;
}
