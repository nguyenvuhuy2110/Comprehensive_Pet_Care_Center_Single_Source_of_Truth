import {
  ComboPackageCardDto,
  CustomerComboPassCardDto,
  DEFAULT_AVATAR_BADGES,
  ServiceCategory,
  UpsertHappyHourRuleInput,
  UpsertVoucherInput,
} from '@pawfect/shared';
import { getStoredAccessToken } from './api-client';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const FALLBACK_COMBO_PACKAGES: ComboPackageCardDto[] = [
  {
    id: 'cmb-10plus2',
    code: 'COMBO-BATH-10PLUS2',
    name: 'Sổ Tắm Đóng Dấu Chân: Mua 10 Tặng 2 Buổi Tắm Thảo Dược',
    serviceId: 'srv-bath',
    serviceName: 'Tắm Thảo Dược & Vệ Sinh 8 Bước Toàn Diện',
    paidSessions: 10,
    bonusSessions: 2,
    totalSessions: 12,
    priceVnd: 1800000,
    validityDays: 365,
    description: 'Dùng chung toàn chuỗi và chia sẻ cho cả gia đình đồng sở hữu!',
  },
  {
    id: 'cmb-antam365',
    code: 'COMBO-GROOM-6PLUS1',
    name: 'Gói Làm Đẹp Quý Tộc: 6 Buổi Cắt Tỉa Tạo Kiểu Tặng 1',
    serviceId: 'srv-full-groom',
    serviceName: 'Trọn Gói Tắm Dưỡng & Cắt Tỉa Tạo Kiểu Hàn Quốc',
    paidSessions: 6,
    bonusSessions: 1,
    totalSessions: 7,
    priceVnd: 2100000,
    validityDays: 365,
    description: 'Mở khóa tự động Vương Miện Boss VIP trên Thẻ Căn Cước Pet ID.',
  },
];

export const FALLBACK_ACTIVE_PASSES: CustomerComboPassCardDto[] = [
  {
    id: 'pass-mochi-01',
    passQrCode: 'STAMP-MOCHI-8899',
    comboName: 'Sổ Tắm Đóng Dấu Chân: Mua 10 Tặng 2 Buổi Tắm Thảo Dược',
    serviceName: 'Tắm Thảo Dược & Vệ Sinh 8 Bước',
    ownerName: 'Phạm Thảo Vy (Mẹ Mochi)',
    petId: 'pet-mochi',
    petName: 'Mochi',
    totalSessions: 12,
    usedSessions: 4,
    remainingSessions: 8,
    expiresAt: new Date(Date.now() + 290 * 86_400_000).toISOString(),
    purchasedAt: new Date(Date.now() - 75 * 86_400_000).toISOString(),
    familyCoOwnersAllowed: ['Ba Gia Bảo (Hoàng Gia Bảo • 0912345679)'],
  },
];

export const FALLBACK_HAPPY_HOUR_RULES = [
  {
    id: 'hh-weekday',
    name: 'Khung Giờ Vàng Thảnh Thơi (Thứ 3 – Thứ 5)',
    daysOfWeek: [2, 3, 4],
    startTime: '09:00',
    endTime: '14:00',
    discountPercent: 15,
    appliesToCategories: [ServiceCategory.SPA_BATH, ServiceCategory.SPA_GROOMING],
    isActive: true,
  },
];

export const FALLBACK_VOUCHERS = [
  {
    code: 'PAW50K',
    title: 'Giảm 50.000đ cho đơn Đồ ăn & Cát từ 300k',
    coinCost: 80,
  },
  {
    code: 'OZONEFREE',
    title: 'Miễn phí nâng cấp Sục Bồn Sữa Thảo Dược Ozone (120k)',
    coinCost: 120,
  },
  {
    code: 'CIAOTREAT',
    title: 'Đổi 1 Gói Súp Thưởng CIAO Cá Ngừ 4 Thanh Miễn Phí',
    coinCost: 60,
  },
];

export { DEFAULT_AVATAR_BADGES };

export async function fetchLoyaltyLiveState() {
  const token = getStoredAccessToken();
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  try {
    const [passesRes, hhRes, vchRes] = await Promise.all([
      fetch(`${API_BASE}/loyalty/combo-passes`, { headers }),
      fetch(`${API_BASE}/loyalty/happy-hours`, { headers }),
      fetch(`${API_BASE}/loyalty/vouchers`, { headers }),
    ]);
    return {
      passes: passesRes.ok
        ? ((await passesRes.json()) as CustomerComboPassCardDto[])
        : FALLBACK_ACTIVE_PASSES,
      happyHours: hhRes.ok ? await hhRes.json() : FALLBACK_HAPPY_HOUR_RULES,
      vouchers: vchRes.ok ? await vchRes.json() : FALLBACK_VOUCHERS,
    };
  } catch {
    return {
      passes: FALLBACK_ACTIVE_PASSES,
      happyHours: FALLBACK_HAPPY_HOUR_RULES,
      vouchers: FALLBACK_VOUCHERS,
    };
  }
}

export async function redeemComboQrStampApi(passQrCode: string) {
  const token = getStoredAccessToken();
  try {
    const res = await fetch(`${API_BASE}/loyalty/combo-passes/redeem-qr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ passQrCode }),
    });
    if (res.ok) return await res.json();
  } catch {
    // fallback handled in UI
  }
  return null;
}

export async function saveHappyHourRuleApi(input: UpsertHappyHourRuleInput) {
  const token = getStoredAccessToken();
  try {
    await fetch(`${API_BASE}/loyalty/happy-hours`, {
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

export async function createVoucherApi(input: UpsertVoucherInput) {
  const token = getStoredAccessToken();
  try {
    await fetch(`${API_BASE}/loyalty/vouchers`, {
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
