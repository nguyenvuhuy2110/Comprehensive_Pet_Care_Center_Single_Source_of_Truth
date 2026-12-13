import {
  buildVietQrTransferPayload,
  OrderCardDto,
  OrderFulfillmentType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PetAgeGroup,
  PetSpecies,
  ProductCategoryType,
  ShopProductCardDto,
  UpsertProductInput,
} from '@pawfect/shared';
import { getStoredAccessToken } from './api-client';
import { fetchLiveCenterSnapshot, getEffectiveAdminBranchFilter } from './live-admin-sync';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const FALLBACK_SHOP_PRODUCTS: ShopProductCardDto[] = [
  {
    id: 'prd-derma',
    sku: 'VET-DOG-DERMA-15KG',
    slug: 'hat-y-te-viem-da-di-ung-hypoallergenic-1-5kg',
    categorySlug: 'thuc-an-y-te-ke-don',
    categoryName: 'Thức Ăn Y Tế Bác Sĩ Khuyên Dùng',
    categoryType: ProductCategoryType.VET_PRESCRIPTION_DIET,
    categoryEmoji: '💚',
    name: 'Hạt Y Tế Thủy Phân Hỗ Trợ Viêm Da & Dị Ứng 1.5kg',
    brand: 'Royal Canin Vet Diet',
    description: 'Đạm thủy phân an toàn tuyệt đối cho cún bị viêm da dị ứng thức ăn.',
    priceVnd: 520000,
    salePriceVnd: null,
    effectivePriceVnd: 520000,
    targetSpecies: [PetSpecies.DOG],
    targetAgeGroup: PetAgeGroup.ALL_AGES,
    ingredients: ['Đạm đậu nành thủy phân', 'Tinh bột tinh chế', 'EPA & DHA'],
    isVetPrescription: true,
    packageWeightGrams: 1500,
    dailyGramPerKg: 21,
    stockQuantity: 14,
    lowStockThreshold: 5,
    isLowStock: false,
  },
  {
    id: 'prd-salmon',
    sku: 'FD-DOG-SALMON-2KG',
    slug: 'hat-ca-hoi-hypoallergenic-cho-poodle-2kg',
    categorySlug: 'hat-kho-dinh-duong',
    categoryName: 'Hạt Khô Dinh Dưỡng',
    categoryType: ProductCategoryType.DRY_FOOD,
    categoryEmoji: '🥣',
    name: 'Hạt Cá Hồi Hữu Cơ Mượt Lông Cho Poodle (Không Gà) 2kg',
    brand: 'Natural Core',
    description: 'Giàu Omega-3 giúp lông xoăn bóng mượt, không chứa đạm gà.',
    priceVnd: 395000,
    salePriceVnd: null,
    effectivePriceVnd: 395000,
    targetSpecies: [PetSpecies.DOG],
    targetAgeGroup: PetAgeGroup.ADULT,
    ingredients: ['Cá hồi hữu cơ', 'Khoai lang', 'Dầu cá Omega-3'],
    isVetPrescription: false,
    packageWeightGrams: 2000,
    dailyGramPerKg: 22,
    stockQuantity: 4, // Chạm ngưỡng cảnh báo tồn tối thiểu!
    lowStockThreshold: 5,
    isLowStock: true,
  },
  {
    id: 'prd-chicken',
    sku: 'FD-DOG-CHICKEN-2KG',
    slug: 'hat-ga-nuong-rau-cu-cho-cun-2kg',
    categorySlug: 'hat-kho-dinh-duong',
    categoryName: 'Hạt Khô Dinh Dưỡng',
    categoryType: ProductCategoryType.DRY_FOOD,
    categoryEmoji: '🥣',
    name: 'Hạt Gà Nướng & Rau Củ Giàu Đạm Cho Cún 2kg',
    brand: 'Royal Canin',
    description: 'Thức ăn hạt vị thịt gà nướng thơm giòn.',
    priceVnd: 380000,
    salePriceVnd: null,
    effectivePriceVnd: 380000,
    targetSpecies: [PetSpecies.DOG],
    targetAgeGroup: PetAgeGroup.ADULT,
    ingredients: ['Thịt gà', 'Mỡ gà', 'Gạo lứt', 'Cà rốt'],
    isVetPrescription: false,
    packageWeightGrams: 2000,
    dailyGramPerKg: 24,
    stockQuantity: 18,
    lowStockThreshold: 5,
    isLowStock: false,
  },
  {
    id: 'prd-tofu-peach',
    sku: 'LT-TOFU-PEACH-6L',
    slug: 'cat-dau-nanh-huong-dao-sua-6l',
    categorySlug: 'cat-ve-sinh-huu-co',
    categoryName: 'Cát Vệ Sinh Hữu Cơ',
    categoryType: ProductCategoryType.CAT_LITTER,
    categoryEmoji: '🌱',
    name: 'Cát Đậu Nành Hữu Cơ Hương Đào Sữa Xả Toilet 6L (2.5kg)',
    brand: 'Cature Tofu',
    description: 'Vón cục trong 2 giây, thơm mùi đào sữa nhẹ nhàng không bụi.',
    priceVnd: 135000,
    salePriceVnd: null,
    effectivePriceVnd: 135000,
    targetSpecies: [PetSpecies.CAT],
    targetAgeGroup: PetAgeGroup.ALL_AGES,
    ingredients: ['Bã đậu nành tự nhiên', 'Hương đào thực phẩm'],
    isVetPrescription: false,
    packageWeightGrams: 2500,
    dailyGramPerKg: 25,
    stockQuantity: 3, // Sắp hết kho!
    lowStockThreshold: 5,
    isLowStock: true,
  },
  {
    id: 'prd-ciao',
    sku: 'WT-CAT-CIAO-TUNA-4PK',
    slug: 'sup-thuong-ciao-ca-ngu-so-diep-4-thanh',
    categorySlug: 'pate-sup-thuong',
    categoryName: 'Pate & Súp Thưởng',
    categoryType: ProductCategoryType.WET_FOOD_PATE,
    categoryEmoji: '🥫',
    name: 'Súp Thưởng CIAO Cá Ngừ & Sò Điệp Nhật Bản (4 thanh)',
    brand: 'Inaba CIAO',
    description: 'Món thưởng quốc dân khiến mọi bé mèo mê tít.',
    priceVnd: 38000,
    salePriceVnd: null,
    effectivePriceVnd: 38000,
    targetSpecies: [PetSpecies.CAT],
    targetAgeGroup: PetAgeGroup.ALL_AGES,
    ingredients: ['Cá ngừ đại dương', 'Sò điệp', 'Trà xanh'],
    isVetPrescription: false,
    packageWeightGrams: 56,
    dailyGramPerKg: null,
    stockQuantity: 42,
    lowStockThreshold: 10,
    isLowStock: false,
  },
  {
    id: 'prd-duck-toy',
    sku: 'TY-DUCK-SQUEAK',
    slug: 'vit-cao-su-vang-chit-chit-dang-yeu',
    categorySlug: 'do-choi-phu-kien-xinh',
    categoryName: 'Đồ Chơi & Phụ Kiện Xinh',
    categoryType: ProductCategoryType.TOYS,
    categoryEmoji: '🧸',
    name: 'Đồ Chơi Vịt Vàng Chít Chít Cao Su Tự Nhiên An Toàn',
    brand: 'Pawfect Boutique',
    description: 'Không chứa BPA, phát tiếng kêu vui tai giải tỏa năng lượng.',
    priceVnd: 55000,
    salePriceVnd: null,
    effectivePriceVnd: 55000,
    targetSpecies: [PetSpecies.DOG, PetSpecies.CAT],
    targetAgeGroup: PetAgeGroup.ALL_AGES,
    ingredients: ['Cao su thiên nhiên không BPA'],
    isVetPrescription: false,
    packageWeightGrams: null,
    dailyGramPerKg: null,
    stockQuantity: 22,
    lowStockThreshold: 5,
    isLowStock: false,
  },
];

const demoVietQr = buildVietQrTransferPayload({
  amountVnd: 428000,
  orderCode: 'SHP-SPA-BUNDLE01',
});

export const FALLBACK_SHOP_ORDERS: OrderCardDto[] = [
  {
    id: 'ord-spa-bundle-1',
    orderCode: 'SHP-SPA-BUNDLE01',
    branchId: 'br-q1',
    branchName: 'Pawfect Care Quận 1',
    customerName: 'Phạm Thảo Vy (Mẹ Mochi)',
    customerPhone: '0912345678',
    forPetName: 'Mochi',
    linkedSpaBookingCode: 'SPA-MOCHI-01',
    linkedSpaPickupTime: new Date(Date.now() + 45 * 60_000).toISOString(),
    fulfillmentType: OrderFulfillmentType.SPA_PICKUP_BUNDLE,
    status: OrderStatus.CONFIRMED,
    paymentMethod: PaymentMethod.VIETQR,
    paymentStatus: PaymentStatus.UNPAID,
    subtotalVnd: 450000,
    discountVnd: 22000,
    shippingFeeVnd: 0,
    totalVnd: 428000,
    vietQrImageUrl: demoVietQr.qrImageUrl,
    vietQrTransferContent: demoVietQr.transferContent,
    createdAt: new Date().toISOString(),
    items: [
      {
        productId: 'prd-salmon',
        productName: 'Hạt Cá Hồi Hữu Cơ Mượt Lông Cho Poodle (Không Gà) 2kg',
        quantity: 1,
        unitPriceVnd: 395000,
        safetyFlagSnapshot: 'SAFE_MATCH',
      },
      {
        productId: 'prd-duck-toy',
        productName: 'Đồ Chơi Vịt Vàng Chít Chít Cao Su Tự Nhiên',
        quantity: 1,
        unitPriceVnd: 55000,
        safetyFlagSnapshot: 'SAFE_MATCH',
      },
    ],
  },
];

export async function fetchAdminProducts(params?: {
  branchId?: string;
  lowStockOnly?: boolean;
}): Promise<ShopProductCardDto[]> {
  try {
    const q = new URLSearchParams();
    if (params?.branchId) q.set('branchId', params.branchId);
    if (params?.lowStockOnly) q.set('lowStockOnly', 'true');
    const res = await fetch(`${API_BASE}/shop/products?${q.toString()}`);
    if (res.ok) {
      const list = (await res.json()) as ShopProductCardDto[];
      if (list.length > 0) return list;
    }
  } catch {
    // fallback
  }
  return params?.lowStockOnly
    ? FALLBACK_SHOP_PRODUCTS.filter((p) => p.isLowStock)
    : FALLBACK_SHOP_PRODUCTS;
}

export async function adjustInventoryApi(
  branchId: string,
  productId: string,
  deltaQuantity: number,
  reason: string,
): Promise<void> {
  const token = getStoredAccessToken();
  try {
    await fetch(`${API_BASE}/shop/inventory/adjust`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ branchId, productId, deltaQuantity, reason }),
    });
  } catch {
    // fallback
  }
}

export async function createProductApi(input: UpsertProductInput): Promise<void> {
  const token = getStoredAccessToken();
  try {
    await fetch(`${API_BASE}/shop/products`, {
      method: 'POST',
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

export async function fetchAdminOrders(): Promise<OrderCardDto[]> {
  const snap = await fetchLiveCenterSnapshot();
  if (snap) {
    return snap.orders;
  }
  const branch = getEffectiveAdminBranchFilter();
  return branch && branch !== 'ALL'
    ? FALLBACK_SHOP_ORDERS.filter((o) => o.branchId === branch)
    : FALLBACK_SHOP_ORDERS;
}

export async function createPosOrderLiveApi(payload: {
  branchId?: string;
  items: { productId: string; productName: string; quantity: number; unitPriceVnd: number }[];
}): Promise<OrderCardDto | null> {
  const token = getStoredAccessToken();
  try {
    const res = await fetch(`${API_BASE}/live/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        branchId: payload.branchId,
        forPetName: 'Khách tại quầy',
        fulfillmentType: OrderFulfillmentType.IN_STORE_POS,
        items: payload.items,
        discountVnd: 0,
        shippingFeeVnd: 0,
      }),
    });
    if (res.ok) return (await res.json()) as OrderCardDto;
  } catch {
    // fallback
  }
  return null;
}

export async function updateOrderStatusApi(
  orderId: string,
  status: OrderStatus,
  markPaid = false,
): Promise<void> {
  const token = getStoredAccessToken();
  try {
    await fetch(`${API_BASE}/live/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ status, markPaid }),
    });
  } catch {
    // fallback
  }
}

export async function cancelOrderRestoreStockApi(orderId: string, reason: string): Promise<void> {
  void reason;
  await updateOrderStatusApi(orderId, OrderStatus.CANCELLED, false);
}
