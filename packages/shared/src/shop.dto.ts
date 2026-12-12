import { z } from 'zod';
import {
  BUSINESS_RULES,
} from './constants';
import {
  OrderFulfillmentType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PetAgeGroup,
  PetSafetyMatchStatus,
  PetSpecies,
  ProductCategoryType,
} from './enums';

// ============================================================================
// PET SAFETY, ALLERGY & VET PRESCRIPTION MATCH ENGINE
// ============================================================================

function normalizeVi(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export interface ProductSafetyEvaluationDto {
  status: PetSafetyMatchStatus;
  badgeLabelVi: string;
  matchedAllergens: string[];
  estimatedFeedingDays: number | null;
}

/**
 * Đối chiếu thành phần sản phẩm với hồ sơ dị ứng & chỉ định bác sĩ của từng bé thú cưng
 */
function containsWholePhraseVi(haystackNorm: string, needleNorm: string): boolean {
  if (!needleNorm) return false;
  const escaped = needleNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(haystackNorm);
}

export function evaluateProductSafetyForPet(params: {
  petName: string;
  petSpecies: PetSpecies;
  petWeightKg: number;
  petAllergenNames: string[];
  vetRecommendedSkusOrIds: string[];
  product: {
    id: string;
    sku: string;
    targetSpecies: PetSpecies[];
    ingredients: string[];
    isVetPrescription: boolean;
    packageWeightGrams?: number | null;
    dailyGramPerKg?: number | null;
  };
}): ProductSafetyEvaluationDto {
  // 1. Kiểm tra xung đột dị ứng trước tiên theo ranh giới từ chuẩn (tránh "gà" khớp nhầm "Omega-3")
  const matchedAllergens: string[] = [];
  for (const allergen of params.petAllergenNames) {
    const normAllergen = normalizeVi(allergen);
    const coreKeyword = normAllergen.replace(/^(thit|dam)\s+/, '').trim();
    const hit = params.product.ingredients.some((ing) => {
      const normIng = normalizeVi(ing);
      return (
        containsWholePhraseVi(normIng, normAllergen) ||
        (coreKeyword.length >= 2 && containsWholePhraseVi(normIng, coreKeyword))
      );
    });
    if (hit) {
      matchedAllergens.push(allergen);
    }
  }

  const estimatedFeedingDays =
    params.product.packageWeightGrams &&
    params.product.dailyGramPerKg &&
    params.product.dailyGramPerKg > 0
      ? Math.max(
          1,
          Math.floor(
            params.product.packageWeightGrams /
              Math.max(15, params.petWeightKg * params.product.dailyGramPerKg),
          ),
        )
      : null;

  if (matchedAllergens.length > 0) {
    return {
      status: PetSafetyMatchStatus.ALLERGY_WARNING,
      badgeLabelVi: `🚨 Chứa ${matchedAllergens.join(', ')} — ${params.petName} bị dị ứng!`,
      matchedAllergens,
      estimatedFeedingDays,
    };
  }

  // 2. Kiểm tra có nằm trong đơn Bác sĩ khuyên dùng của bé không
  const isPrescribedForPet =
    params.vetRecommendedSkusOrIds.includes(params.product.id) ||
    params.vetRecommendedSkusOrIds.includes(params.product.sku);

  if (isPrescribedForPet || (params.product.isVetPrescription && params.product.targetSpecies.includes(params.petSpecies))) {
    return {
      status: PetSafetyMatchStatus.VET_RECOMMENDED,
      badgeLabelVi: `💚 Bác sĩ khuyên dùng cho ${params.petName}`,
      matchedAllergens: [],
      estimatedFeedingDays,
    };
  }

  // 3. Kiểm tra đúng loài (Chó / Mèo)
  if (!params.product.targetSpecies.includes(params.petSpecies)) {
    return {
      status: PetSafetyMatchStatus.SPECIES_MISMATCH,
      badgeLabelVi: `Dành cho loài khác`,
      matchedAllergens: [],
      estimatedFeedingDays: null,
    };
  }

  return {
    status: PetSafetyMatchStatus.SAFE_MATCH,
    badgeLabelVi: `🐾 An toàn & phù hợp với ${params.petName}`,
    matchedAllergens: [],
    estimatedFeedingDays,
  };
}

// ============================================================================
// NAPAS VIETQR QUICKLINK BUILDER
// ============================================================================

export function buildVietQrTransferPayload(params: {
  bankId?: string;
  accountNo?: string;
  accountName?: string;
  amountVnd: number;
  orderCode: string;
}): {
  qrImageUrl: string;
  transferContent: string;
  bankId: string;
  accountNo: string;
  accountName: string;
} {
  const bankId = params.bankId || 'MB';
  const accountNo = params.accountNo || '0000123456789';
  const accountName = params.accountName || 'TRUNG TAM THU CUNG PAWFECT CARE';
  const transferContent = `PAWFECT ${params.orderCode}`;
  const qrImageUrl = `https://img.vietqr.io/image/${bankId}-${accountNo}-compact2.png?amount=${params.amountVnd}&addInfo=${encodeURIComponent(
    transferContent,
  )}&accountName=${encodeURIComponent(accountName)}`;

  return {
    qrImageUrl,
    transferContent,
    bankId,
    accountNo,
    accountName,
  };
}

// ============================================================================
// PRODUCTS, INVENTORY, ORDERS & SMART PANTRY SCHEMAS & DTOS
// ============================================================================

export const UpsertProductSchema = z.object({
  sku: z.string().min(3).max(40),
  name: z.string().min(3).max(160),
  brand: z.string().min(2).max(80),
  categorySlug: z.string().min(2).max(80),
  description: z.string().max(600).optional().nullable(),
  priceVnd: z.number().int().min(1000),
  salePriceVnd: z.number().int().min(1000).optional().nullable(),
  targetSpecies: z.array(z.nativeEnum(PetSpecies)).min(1),
  targetAgeGroup: z.nativeEnum(PetAgeGroup).default(PetAgeGroup.ALL_AGES),
  ingredients: z.array(z.string()).default([]),
  isVetPrescription: z.boolean().default(false),
  packageWeightGrams: z.number().int().positive().optional().nullable(),
  dailyGramPerKg: z.number().positive().optional().nullable(),
  initialStockPerBranch: z.number().int().min(0).default(20),
});

export type UpsertProductInput = z.infer<typeof UpsertProductSchema>;

export const AdjustInventorySchema = z.object({
  branchId: z.string().min(1),
  productId: z.string().min(1),
  deltaQuantity: z.number().int().refine((n) => n !== 0, 'Số lượng điều chỉnh phải khác 0'),
  lowStockThreshold: z.number().int().min(0).optional(),
  reason: z.string().min(2, 'Vui lòng ghi rõ lý do nhập/xuất kho').max(200),
});

export const OrderCartItemInputSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(99),
});

export const CreateShopOrderSchema = z.object({
  branchId: z.string().min(1),
  forPetId: z.string().optional().nullable(),
  linkedAppointmentId: z.string().optional().nullable(),
  fulfillmentType: z.nativeEnum(OrderFulfillmentType),
  paymentMethod: z.nativeEnum(PaymentMethod),
  shippingAddress: z.string().max(300).optional().nullable(),
  note: z.string().max(300).optional().nullable(),
  items: z.array(OrderCartItemInputSchema).min(1, 'Giỏ hàng cần có ít nhất 1 sản phẩm'),
});

export type CreateShopOrderInput = z.infer<typeof CreateShopOrderSchema>;

export const CancelShopOrderSchema = z.object({
  reason: z.string().min(2, 'Vui lòng nhập lý do hủy đơn').max(250),
});

export interface ShopProductCardDto {
  id: string;
  sku: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  categoryType: ProductCategoryType;
  categoryEmoji: string;
  name: string;
  brand: string;
  description: string | null;
  priceVnd: number;
  salePriceVnd: number | null;
  effectivePriceVnd: number;
  targetSpecies: PetSpecies[];
  targetAgeGroup: PetAgeGroup;
  ingredients: string[];
  isVetPrescription: boolean;
  packageWeightGrams: number | null;
  dailyGramPerKg: number | null;
  stockQuantity: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  safetyEvaluation?: ProductSafetyEvaluationDto;
}

export interface SmartPantryBowlDto {
  id: string;
  petId: string;
  petName: string;
  productId: string;
  productSku: string;
  productName: string;
  packageWeightGrams: number;
  dailyConsumptionGrams: number;
  purchasedAt: string;
  estimatedRunOutDate: string;
  daysLeft: number;
  fillPercent: number;
  needsRefillAlert: boolean;
}

export interface OrderCardDto {
  id: string;
  orderCode: string;
  branchId: string;
  branchName: string;
  customerName: string;
  customerPhone: string;
  forPetName: string | null;
  linkedSpaBookingCode: string | null;
  linkedSpaPickupTime: string | null;
  fulfillmentType: OrderFulfillmentType;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotalVnd: number;
  discountVnd: number;
  shippingFeeVnd: number;
  totalVnd: number;
  vietQrImageUrl: string | null;
  vietQrTransferContent: string | null;
  createdAt: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unitPriceVnd: number;
    safetyFlagSnapshot: string | null;
  }[];
}

export function calculateOrderPricingPreview(params: {
  subtotalVnd: number;
  fulfillmentType: OrderFulfillmentType;
}): {
  discountVnd: number;
  shippingFeeVnd: number;
  totalVnd: number;
} {
  const isSpaBundle = params.fulfillmentType === OrderFulfillmentType.SPA_PICKUP_BUNDLE;
  const discountVnd = isSpaBundle
    ? Math.round(
        (params.subtotalVnd * BUSINESS_RULES.PICKUP_CROSS_SELL_DISCOUNT_PERCENT) / 100 / 1000,
      ) * 1000
    : 0;
  const shippingFeeVnd =
    params.fulfillmentType === OrderFulfillmentType.HOME_DELIVERY && params.subtotalVnd < 400000
      ? 25000
      : 0;

  return {
    discountVnd,
    shippingFeeVnd,
    totalVnd: Math.max(0, params.subtotalVnd - discountVnd + shippingFeeVnd),
  };
}
