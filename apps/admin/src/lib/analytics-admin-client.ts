import {
  AnalyticsPeriod,
  ExecutiveDashboardDto,
  MembershipTier,
  PAWFECT_THEME,
  PetSpecies,
  ServiceCategory,
  ServiceReviewDto,
  UserRole,
  buildExecutiveAnalyticsCsv,
} from '@pawfect/shared';
import { getStoredAccessToken } from './api-client';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const FALLBACK_BRANCHES_LIST = [
  { id: 'br-q1', code: 'PAW-Q1', name: 'Pawfect Flagship Quận 1' },
  { id: 'br-q2', code: 'PAW-TD', name: 'Pawfect Thảo Điền Quận 2' },
  { id: 'br-q7', code: 'PAW-PMH', name: 'Pawfect Phú Mỹ Hưng Quận 7' },
];

export function buildFallbackExecutiveDashboard(
  period: AnalyticsPeriod = '30D',
  branchId?: string,
): ExecutiveDashboardDto {
  const multiplier = period === '7D' ? 0.28 : period === '30D' ? 1 : period === '90D' ? 2.85 : 3.6;

  const allBranches = [
    {
      branchId: 'br-q1',
      branchCode: 'PAW-Q1',
      branchName: 'Pawfect Flagship Quận 1',
      spaVnd: Math.round(68_400_000 * multiplier),
      vetVnd: Math.round(54_200_000 * multiplier),
      shopVnd: Math.round(49_500_000 * multiplier),
      comboCashflowVnd: Math.round(21_600_000 * multiplier),
      occupancyPercent: 84.5,
      avgRating: 4.96,
      completedServices: Math.round(248 * multiplier),
    },
    {
      branchId: 'br-q2',
      branchCode: 'PAW-TD',
      branchName: 'Pawfect Thảo Điền Quận 2',
      spaVnd: Math.round(58_900_000 * multiplier),
      vetVnd: Math.round(41_800_000 * multiplier),
      shopVnd: Math.round(44_300_000 * multiplier),
      comboCashflowVnd: Math.round(18_000_000 * multiplier),
      occupancyPercent: 79.2,
      avgRating: 4.92,
      completedServices: Math.round(205 * multiplier),
    },
    {
      branchId: 'br-q7',
      branchCode: 'PAW-PMH',
      branchName: 'Pawfect Phú Mỹ Hưng Quận 7',
      spaVnd: Math.round(46_200_000 * multiplier),
      vetVnd: Math.round(37_500_000 * multiplier),
      shopVnd: Math.round(35_800_000 * multiplier),
      comboCashflowVnd: Math.round(14_400_000 * multiplier),
      occupancyPercent: 73.8,
      avgRating: 4.94,
      completedServices: Math.round(176 * multiplier),
    },
  ].map((b) => ({
    ...b,
    totalRevenueVnd: b.spaVnd + b.vetVnd + b.shopVnd,
  }));

  const filteredBranches = branchId
    ? allBranches.filter((b) => b.branchId === branchId)
    : allBranches;
  const activeBranches = filteredBranches.length > 0 ? filteredBranches : allBranches;

  const spaRevenueVnd = activeBranches.reduce((acc, b) => acc + b.spaVnd, 0);
  const vetRevenueVnd = activeBranches.reduce((acc, b) => acc + b.vetVnd, 0);
  const shopRevenueVnd = activeBranches.reduce((acc, b) => acc + b.shopVnd, 0);
  const totalRevenueVnd = spaRevenueVnd + vetRevenueVnd + shopRevenueVnd;
  const comboUpfrontCashflowVnd = activeBranches.reduce((acc, b) => acc + b.comboCashflowVnd, 0);
  const spaSlotOccupancyPercent = Number(
    (
      activeBranches.reduce((acc, b) => acc + b.occupancyPercent, 0) / activeBranches.length
    ).toFixed(1),
  );

  const dailyTrend = Array.from({ length: 10 }).map((_, idx) => {
    const d = new Date(Date.now() - (9 - idx) * 86_400_000);
    const wave = 0.82 + ((idx * 37) % 35) / 100;
    const baseDaily = totalRevenueVnd / 10;
    const spaVnd = Math.round(baseDaily * 0.4 * wave);
    const vetVnd = Math.round(baseDaily * 0.31 * (1.75 - wave * 0.6));
    const shopVnd = Math.round(baseDaily * 0.29 * wave);
    return {
      dateLabel: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
      isoDate: d.toISOString().slice(0, 10),
      spaVnd,
      vetVnd,
      shopVnd,
      totalVnd: spaVnd + vetVnd + shopVnd,
    };
  });

  const allStaffKpis = [
    {
      staffProfileId: 'sp-linh',
      userId: 'usr-groomer-linh',
      fullName: 'Trần Khánh Linh',
      role: UserRole.GROOMER,
      title: 'Master Groomer Chuẩn Asian Fusion',
      branchId: 'br-q1',
      branchName: 'Pawfect Flagship Quận 1',
      specialties: ['Cắt tỉa Teddy Poodle', 'Nhuộm tai hữu cơ', 'Spa mèo nhát nước'],
      completedAppointments: Math.round(92 * multiplier),
      revenueGeneratedVnd: Math.round(41_400_000 * multiplier),
      commissionRatePercent: 12,
      estimatedCommissionVnd: Math.round(41_400_000 * multiplier * 0.12),
      ratingAvg: 4.98,
      ratingCount: 126,
      fiveStarPercent: 98,
      recentHighlightComment:
        'Chị Linh cắt form mặt tròn cho Mochi xinh xỉu, thơm phấn em bé suốt 1 tuần!',
    },
    {
      staffProfileId: 'sp-minh',
      userId: 'usr-vet-minh',
      fullName: 'BS. Nguyễn Hoàng Minh',
      role: UserRole.VET,
      title: 'Bác sĩ Trưởng khoa Nội & Da liễu',
      branchId: 'br-q1',
      branchName: 'Pawfect Flagship Quận 1',
      specialties: ['Da liễu dị ứng', 'Tiêm phòng không đau', 'Cấp cứu SOS 24/7'],
      completedAppointments: Math.round(78 * multiplier),
      revenueGeneratedVnd: Math.round(54_200_000 * multiplier),
      commissionRatePercent: 15,
      estimatedCommissionVnd: Math.round(54_200_000 * multiplier * 0.15),
      ratingAvg: 4.97,
      ratingCount: 114,
      fiveStarPercent: 97,
      recentHighlightComment:
        'Bác sĩ Minh tiêm mát tay cực kỳ, bé Lu không kêu một tiếng nào luôn!',
    },
    {
      staffProfileId: 'sp-thao',
      userId: 'usr-groomer-thao',
      fullName: 'Lê Phương Thảo',
      role: UserRole.GROOMER,
      title: 'Senior Pet Stylist',
      branchId: 'br-q2',
      branchName: 'Pawfect Thảo Điền Quận 2',
      specialties: ['Tắm sục bồn sữa thảo dược', 'Chải rụng lông Corgi/Husky'],
      completedAppointments: Math.round(81 * multiplier),
      revenueGeneratedVnd: Math.round(36_800_000 * multiplier),
      commissionRatePercent: 12,
      estimatedCommissionVnd: Math.round(36_800_000 * multiplier * 0.12),
      ratingAvg: 4.93,
      ratingCount: 89,
      fiveStarPercent: 94,
      recentHighlightComment: 'Chải sạch lớp lông rụng mùa hè cho Bơ, sấy khô kỹ càng.',
    },
    {
      staffProfileId: 'sp-khoa',
      userId: 'usr-vet-khoa',
      fullName: 'BS. Đặng Đăng Khoa',
      role: UserRole.VET,
      title: 'Bác sĩ Chẩn đoán Hình ảnh & Dinh dưỡng',
      branchId: 'br-q7',
      branchName: 'Pawfect Phú Mỹ Hưng Quận 7',
      specialties: ['Siêu âm tổng quát', 'Tầm soát thận mèo già', 'Tư vấn hạt y tế'],
      completedAppointments: Math.round(64 * multiplier),
      revenueGeneratedVnd: Math.round(37_500_000 * multiplier),
      commissionRatePercent: 15,
      estimatedCommissionVnd: Math.round(37_500_000 * multiplier * 0.15),
      ratingAvg: 4.95,
      ratingCount: 74,
      fiveStarPercent: 96,
      recentHighlightComment: 'Kê đơn thuốc đồng bộ gia đình rất tiện, hỏi thăm sau 3 ngày chu đáo.',
    },
  ];

  const staffKpis = branchId
    ? allStaffKpis.filter((s) => s.branchId === branchId)
    : allStaffKpis;

  const churnRiskCustomers = [
    {
      customerId: 'cust-churn-1',
      fullName: 'Đỗ Ngọc Lan Anh',
      phone: '0908112233',
      membershipTier: MembershipTier.GOLD,
      pawCoins: 340,
      petNames: ['Bơ (Corgi)', 'Sữa (Mèo Anh)'],
      lastActivityAt: new Date(Date.now() - 68 * 86_400_000).toISOString(),
      daysSinceLastVisit: 68,
      lifetimeSpendVnd: 12_450_000,
      suggestedWinbackOfferVi:
        'Nhắn Zalo tặng +30 Paw Coins & Ưu đãi Happy Hour -15% tuần này',
    },
    {
      customerId: 'cust-churn-2',
      fullName: 'Trương Quốc Tuấn',
      phone: '0933445566',
      membershipTier: MembershipTier.SILVER,
      pawCoins: 165,
      petNames: ['Simba (Golden 28kg)'],
      lastActivityAt: new Date(Date.now() - 84 * 86_400_000).toISOString(),
      daysSinceLastVisit: 84,
      lifetimeSpendVnd: 8_900_000,
      suggestedWinbackOfferVi:
        'Tặng Voucher Giảm 25% Gói Tắm Thảo Dược + Cắt Móng Miễn Phí',
    },
    {
      customerId: 'cust-churn-3',
      fullName: 'Võ Minh Thư',
      phone: '0977889900',
      membershipTier: MembershipTier.MEMBER,
      pawCoins: 85,
      petNames: ['Mật (Pomeranian)'],
      lastActivityAt: new Date(Date.now() - 51 * 86_400_000).toISOString(),
      daysSinceLastVisit: 51,
      lifetimeSpendVnd: 3_620_000,
      suggestedWinbackOfferVi:
        'Nhắc lịch vệ sinh tuyến hôi + Giảm 10% mua kèm hạt Royal Canin',
    },
  ];

  const topProducts = [
    {
      productId: 'prd-rc-hypo',
      sku: 'RC-HYPO-2KG',
      name: 'Hạt Royal Canin Hypoallergenic Thủy Phân Chống Dị Ứng 2kg',
      categoryName: 'Thức ăn hạt Y tế',
      unitsSold: Math.round(94 * multiplier),
      revenueVnd: Math.round(54_520_000 * multiplier),
    },
    {
      productId: 'prd-ciao-churu',
      sku: 'CIAO-SALMON-20',
      name: 'Súp Thưởng Ciao Churu Cá Hồi Tuyết Không Gà (Hộp 20 thanh)',
      categoryName: 'Bánh thưởng & Súp',
      unitsSold: Math.round(168 * multiplier),
      revenueVnd: Math.round(31_080_000 * multiplier),
    },
    {
      productId: 'prd-tofu-mint',
      sku: 'LITTER-TOFU-6L',
      name: 'Cát Đậu Nành Hữu Cơ Hương Trà Xanh Bạc Hà 6L',
      categoryName: 'Cát vệ sinh',
      unitsSold: Math.round(142 * multiplier),
      revenueVnd: Math.round(21_300_000 * multiplier),
    },
  ];

  const lowStockItems = [
    {
      branchId: 'br-q1',
      branchName: 'Pawfect Flagship Quận 1',
      productId: 'prd-shampoo-oat',
      sku: 'SPA-OATMEAL-500',
      productName: 'Sữa Tắm Yến Mạch Dịu Da Nhạy Cảm TropiClean 500ml',
      quantity: 3,
      lowStockThreshold: 6,
    },
    {
      branchId: 'br-q2',
      branchName: 'Pawfect Thảo Điền Quận 2',
      productId: 'prd-rc-hypo',
      sku: 'RC-HYPO-2KG',
      productName: 'Hạt Royal Canin Hypoallergenic Thủy Phân 2kg',
      quantity: 4,
      lowStockThreshold: 8,
    },
  ];

  const safeDiv = Math.max(1, totalRevenueVnd);

  return {
    period,
    selectedBranchId: branchId || null,
    generatedAt: new Date().toISOString(),
    summary: {
      totalRevenueVnd,
      revenueGrowthPercent: 18.4,
      spaRevenueVnd,
      vetRevenueVnd,
      shopRevenueVnd,
      comboUpfrontCashflowVnd,
      spaSlotOccupancyPercent,
      completedAppointmentsCount: activeBranches.reduce((acc, b) => acc + b.completedServices, 0),
      completedOrdersCount: Math.round(312 * multiplier),
      averageStarRating: 4.96,
      activeChurnRiskCount: churnRiskCustomers.length,
      lowStockAlertCount: lowStockItems.length,
    },
    pillarBreakdown: [
      {
        pillar: 'SPA',
        labelVi: 'Spa, Tắm & Cắt tỉa',
        revenueVnd: spaRevenueVnd,
        sharePercent: Number(((spaRevenueVnd / safeDiv) * 100).toFixed(1)),
        pastelColorHex: '#FFEAE5',
        accentColorHex: PAWFECT_THEME.colors.primaryPeachPaw,
        iconEmoji: '🫧',
      },
      {
        pillar: 'VET',
        labelVi: 'Thú y & Lưu chuồng VIP',
        revenueVnd: vetRevenueVnd,
        sharePercent: Number(((vetRevenueVnd / safeDiv) * 100).toFixed(1)),
        pastelColorHex: '#E4F7F4',
        accentColorHex: PAWFECT_THEME.colors.secondaryMintBubble,
        iconEmoji: '🩺',
      },
      {
        pillar: 'SHOP',
        labelVi: 'Smart Pet Shop',
        revenueVnd: shopRevenueVnd,
        sharePercent: Number(((shopRevenueVnd / safeDiv) * 100).toFixed(1)),
        pastelColorHex: '#FFF5D6',
        accentColorHex: PAWFECT_THEME.colors.accentButterBiscuit,
        iconEmoji: '🛍️',
      },
    ],
    dailyTrend,
    branchComparison: allBranches,
    staffKpis,
    churnRiskCustomers,
    topProducts,
    lowStockItems,
  };
}

export const FALLBACK_SERVICE_REVIEWS: ServiceReviewDto[] = [
  {
    id: 'rev-01',
    appointmentId: 'appt-mochi-01',
    serviceName: 'Trọn Gói Tắm Dưỡng & Cắt Tỉa Tạo Kiểu Hàn Quốc',
    serviceCategory: ServiceCategory.SPA_GROOMING,
    petId: 'pet-mochi',
    petName: 'Mochi',
    petSpecies: PetSpecies.DOG,
    customerId: 'usr-vy',
    customerName: 'Phạm Thảo Vy (Mẹ Mochi)',
    staffProfileId: 'sp-linh',
    staffName: 'Trần Khánh Linh',
    staffRole: UserRole.GROOMER,
    staffTitle: 'Master Groomer Chuẩn Asian Fusion',
    branchId: 'br-q1',
    branchName: 'Pawfect Flagship Quận 1',
    rating: 5,
    comment:
      '[Tắm sạch thơm phức 🫧 • Cắt tỉa chuẩn form tròn xoe ✂️] Chị Linh cắt tỉa đúng công thức lưu sẵn 6mm của Mochi, kèm Phiếu Bé Ngoan dễ thương quá chừng!',
    photoUrls: [],
    createdAt: new Date(Date.now() - 6 * 3600_000).toISOString(),
  },
  {
    id: 'rev-02',
    appointmentId: 'appt-lu-vet-02',
    serviceName: 'Tiêm Phòng Vaccine Đa Giá & Khám Tổng Quát',
    serviceCategory: ServiceCategory.VET_VACCINE,
    petId: 'pet-lu',
    petName: 'Lu',
    petSpecies: PetSpecies.CAT,
    customerId: 'usr-vy',
    customerName: 'Hoàng Gia Bảo (Ba Mochi & Lu)',
    staffProfileId: 'sp-minh',
    staffName: 'BS. Nguyễn Hoàng Minh',
    staffRole: UserRole.VET,
    staffTitle: 'Bác sĩ Trưởng khoa Nội & Da liễu',
    branchId: 'br-q1',
    branchName: 'Pawfect Flagship Quận 1',
    rating: 5,
    comment:
      '[Bác sĩ mát tay, giải thích kỹ 🩺 • Nhẹ nhàng với bé nhát 🐾] Bác sĩ Minh ân cần, tiêm nhẹ tênh không kêu tiếng nào, bé Lu còn được tặng huy hiệu Dũng Sĩ Tiêm Phòng!',
    photoUrls: [],
    createdAt: new Date(Date.now() - 28 * 3600_000).toISOString(),
  },
  {
    id: 'rev-03',
    appointmentId: 'appt-bo-spa-03',
    serviceName: 'Tắm Thảo Dược Khử Mùi & Chải Lông Rụng Corgi',
    serviceCategory: ServiceCategory.SPA_BATH,
    petId: 'pet-bo',
    petName: 'Bơ',
    petSpecies: PetSpecies.DOG,
    customerId: 'usr-lananh',
    customerName: 'Đỗ Ngọc Lan Anh',
    staffProfileId: 'sp-thao',
    staffName: 'Lê Phương Thảo',
    staffRole: UserRole.GROOMER,
    staffTitle: 'Senior Pet Stylist',
    branchId: 'br-q2',
    branchName: 'Pawfect Thảo Điền Quận 2',
    rating: 5,
    comment:
      '[Tắm sạch thơm phức 🫧] Bơ giảm rụng lông hẳn, lúc đón còn nhận luôn bịch hạt đã gói sẵn ở quầy lễ tân giảm 5% cực tiện.',
    photoUrls: [],
    createdAt: new Date(Date.now() - 52 * 3600_000).toISOString(),
  },
];

export async function fetchExecutiveDashboard(
  period: AnalyticsPeriod,
  branchId?: string,
): Promise<ExecutiveDashboardDto> {
  try {
    const token = getStoredAccessToken();
    const qs = new URLSearchParams({ period });
    if (branchId) qs.set('branchId', branchId);
    const res = await fetch(`${API_BASE}/analytics/executive-dashboard?${qs.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.ok) {
      return (await res.json()) as ExecutiveDashboardDto;
    }
  } catch {
    // Graceful fallback when API/DB is offline locally
  }
  return buildFallbackExecutiveDashboard(period, branchId);
}

export async function downloadExecutiveCsvReport(
  dashboard: ExecutiveDashboardDto,
): Promise<void> {
  let csvText: string | null = null;
  try {
    const token = getStoredAccessToken();
    const qs = new URLSearchParams({ period: dashboard.period });
    if (dashboard.selectedBranchId) qs.set('branchId', dashboard.selectedBranchId);
    const res = await fetch(`${API_BASE}/analytics/export-csv?${qs.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.ok) {
      csvText = await res.text();
    }
  } catch {
    // Fallback to shared generator
  }
  if (!csvText) {
    csvText = buildExecutiveAnalyticsCsv(dashboard);
  }

  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const datePart = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `Pawfect_Executive_Report_${dashboard.period}_${datePart}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function fetchServiceReviews(branchId?: string): Promise<ServiceReviewDto[]> {
  try {
    const qs = new URLSearchParams();
    if (branchId) qs.set('branchId', branchId);
    const res = await fetch(`${API_BASE}/analytics/reviews?${qs.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as ServiceReviewDto[];
      if (data.length > 0) return data;
    }
  } catch {
    // Fallback
  }
  return branchId
    ? FALLBACK_SERVICE_REVIEWS.filter((r) => r.branchId === branchId)
    : FALLBACK_SERVICE_REVIEWS;
}
