import { z } from 'zod';
import { MembershipTier, PetSpecies, ServiceCategory, UserRole } from './enums';

// ============================================================================
// EXECUTIVE ANALYTICS & MULTI-BRANCH CHAIN DASHBOARD SCHEMAS (BATCH 7 - v0.7.0)
// ============================================================================

export const AnalyticsPeriodEnum = z.enum(['7D', '30D', '90D', 'YTD']);
export type AnalyticsPeriod = z.infer<typeof AnalyticsPeriodEnum>;

export const AnalyticsQuerySchema = z.object({
  period: AnalyticsPeriodEnum.default('30D'),
  branchId: z.string().optional(),
  churnThresholdDays: z.coerce.number().int().min(14).max(365).default(45),
});
export type AnalyticsQueryInput = z.infer<typeof AnalyticsQuerySchema>;

export interface RevenuePillarBreakdownDto {
  pillar: 'SPA' | 'VET' | 'SHOP';
  labelVi: string;
  revenueVnd: number;
  sharePercent: number;
  pastelColorHex: string;
  accentColorHex: string;
  iconEmoji: string;
}

export interface DailyRevenueTrendPointDto {
  dateLabel: string;
  isoDate: string;
  spaVnd: number;
  vetVnd: number;
  shopVnd: number;
  totalVnd: number;
}

export interface BranchComparisonMetricDto {
  branchId: string;
  branchCode: string;
  branchName: string;
  totalRevenueVnd: number;
  spaVnd: number;
  vetVnd: number;
  shopVnd: number;
  comboCashflowVnd: number;
  occupancyPercent: number;
  avgRating: number;
  completedServices: number;
}

export interface StaffKpiItemDto {
  staffProfileId: string;
  userId: string;
  fullName: string;
  role: UserRole;
  title: string;
  branchId: string;
  branchName: string;
  specialties: string[];
  completedAppointments: number;
  revenueGeneratedVnd: number;
  estimatedCommissionVnd: number;
  commissionRatePercent: number;
  ratingAvg: number;
  ratingCount: number;
  fiveStarPercent: number;
  recentHighlightComment: string | null;
}

export interface ChurnRiskCustomerDto {
  customerId: string;
  fullName: string;
  phone: string;
  membershipTier: MembershipTier;
  pawCoins: number;
  petNames: string[];
  lastActivityAt: string;
  daysSinceLastVisit: number;
  lifetimeSpendVnd: number;
  suggestedWinbackOfferVi: string;
}

export interface TopSellingProductDto {
  productId: string;
  sku: string;
  name: string;
  categoryName: string;
  unitsSold: number;
  revenueVnd: number;
}

export interface LowStockAnalyticsAlertDto {
  branchId: string;
  branchName: string;
  productId: string;
  sku: string;
  productName: string;
  quantity: number;
  lowStockThreshold: number;
}

export interface ExecutiveDashboardSummaryDto {
  totalRevenueVnd: number;
  revenueGrowthPercent: number;
  spaRevenueVnd: number;
  vetRevenueVnd: number;
  shopRevenueVnd: number;
  comboUpfrontCashflowVnd: number;
  spaSlotOccupancyPercent: number;
  completedAppointmentsCount: number;
  completedOrdersCount: number;
  averageStarRating: number;
  activeChurnRiskCount: number;
  lowStockAlertCount: number;
}

export interface ExecutiveDashboardDto {
  period: AnalyticsPeriod;
  selectedBranchId: string | null;
  generatedAt: string;
  summary: ExecutiveDashboardSummaryDto;
  pillarBreakdown: RevenuePillarBreakdownDto[];
  dailyTrend: DailyRevenueTrendPointDto[];
  branchComparison: BranchComparisonMetricDto[];
  staffKpis: StaffKpiItemDto[];
  churnRiskCustomers: ChurnRiskCustomerDto[];
  topProducts: TopSellingProductDto[];
  lowStockItems: LowStockAnalyticsAlertDto[];
}

// ============================================================================
// STAFF STAR RATING & CUSTOMER SERVICE REVIEWS (RULE 4.1.4: 1 REVIEW / APPT)
// ============================================================================

export const REVIEW_QUICK_PRAISE_TAGS: string[] = [
  'Tắm sạch thơm phức 🫧',
  'Cắt tỉa chuẩn form tròn xoe ✂️',
  'Nhẹ nhàng với bé nhát 🐾',
  'Bác sĩ mát tay, giải thích kỹ 🩺',
  'Quầy lễ tân chu đáo 🎀',
];

export const CreateServiceReviewSchema = z.object({
  appointmentId: z.string().min(1, 'Vui lòng chọn lịch hẹn cần đánh giá'),
  rating: z
    .number()
    .int()
    .min(1, 'Số sao tối thiểu là 1')
    .max(5, 'Số sao tối đa là 5'),
  comment: z.string().max(600, 'Nhận xét tối đa 600 ký tự').optional(),
  quickTags: z.array(z.string().max(80)).max(6).optional(),
  photoUrls: z.array(z.string()).max(4).optional(),
});
export type CreateServiceReviewInput = z.infer<typeof CreateServiceReviewSchema>;

export interface ServiceReviewDto {
  id: string;
  appointmentId: string;
  serviceName: string;
  serviceCategory: ServiceCategory;
  petId: string;
  petName: string;
  petSpecies: PetSpecies;
  customerId: string;
  customerName: string;
  staffProfileId: string | null;
  staffName: string;
  staffRole: UserRole;
  staffTitle: string;
  branchId: string;
  branchName: string;
  rating: number;
  comment: string | null;
  photoUrls: string[];
  createdAt: string;
}

export interface ReviewableAppointmentDto {
  appointmentId: string;
  scheduledAt: string;
  completedAt: string | null;
  serviceName: string;
  serviceCategory: ServiceCategory;
  branchName: string;
  petId: string;
  petName: string;
  petSpecies: PetSpecies;
  staffProfileId: string | null;
  staffName: string;
  staffRole: UserRole;
  staffTitle: string;
  existingReview: ServiceReviewDto | null;
}

// ============================================================================
// UNIFIED NOTIFICATION CENTER (SPA, MEDICATION, VACCINE, SMART PANTRY, BIRTHDAY)
// ============================================================================

export type NotificationCenterCategory =
  | 'ALL'
  | 'SPA_PROGRESS'
  | 'MEDICATION'
  | 'VACCINE_REMINDER'
  | 'SMART_PANTRY'
  | 'BIRTHDAY_PROMO'
  | 'SYSTEM';

export interface NotificationCategoryMeta {
  category: Exclude<NotificationCenterCategory, 'ALL'>;
  labelVi: string;
  iconEmoji: string;
  pastelBgHex: string;
  badgeTextHex: string;
}

export const NOTIFICATION_CATEGORIES_CATALOG: NotificationCategoryMeta[] = [
  {
    category: 'SPA_PROGRESS',
    labelVi: 'Tiến trình Spa',
    iconEmoji: '🫧',
    pastelBgHex: '#E4F7F4',
    badgeTextHex: '#1F7A70',
  },
  {
    category: 'MEDICATION',
    labelVi: 'Giờ uống thuốc',
    iconEmoji: '💊',
    pastelBgHex: '#FFEAE5',
    badgeTextHex: '#C84B3B',
  },
  {
    category: 'VACCINE_REMINDER',
    labelVi: 'Lịch tiêm & Y tế',
    iconEmoji: '💉',
    pastelBgHex: '#F3ECFF',
    badgeTextHex: '#6B3FA0',
  },
  {
    category: 'SMART_PANTRY',
    labelVi: 'Sắp hết hạt / cát',
    iconEmoji: '🥣',
    pastelBgHex: '#FFF5D6',
    badgeTextHex: '#9C6B00',
  },
  {
    category: 'BIRTHDAY_PROMO',
    labelVi: 'Sinh nhật & Ưu đãi',
    iconEmoji: '🎂',
    pastelBgHex: '#FFE8F2',
    badgeTextHex: '#B8326A',
  },
  {
    category: 'SYSTEM',
    labelVi: 'Thông báo hệ thống',
    iconEmoji: '🐾',
    pastelBgHex: '#F5EFE6',
    badgeTextHex: '#4A3728',
  },
];

export function resolveNotificationCategoryMeta(rawCategory: string): NotificationCategoryMeta {
  const upper = (rawCategory || '').toUpperCase();
  if (upper.includes('SPA') || upper.includes('GROOM')) {
    return NOTIFICATION_CATEGORIES_CATALOG[0];
  }
  if (upper.includes('MED') || upper.includes('PILL') || upper.includes('FOLLOW_UP')) {
    return NOTIFICATION_CATEGORIES_CATALOG[1];
  }
  if (upper.includes('VACCIN') || upper.includes('VET') || upper.includes('DEWORM') || upper.includes('CARE')) {
    return NOTIFICATION_CATEGORIES_CATALOG[2];
  }
  if (upper.includes('PANTRY') || upper.includes('FOOD') || upper.includes('REFILL') || upper.includes('ORDER')) {
    return NOTIFICATION_CATEGORIES_CATALOG[3];
  }
  if (upper.includes('BIRTHDAY') || upper.includes('COMBO') || upper.includes('COIN') || upper.includes('HAPPY')) {
    return NOTIFICATION_CATEGORIES_CATALOG[4];
  }
  return NOTIFICATION_CATEGORIES_CATALOG[5];
}

export interface NotificationItemDto {
  id: string;
  title: string;
  body: string;
  category: Exclude<NotificationCenterCategory, 'ALL'>;
  rawCategory: string;
  labelVi: string;
  iconEmoji: string;
  pastelBgHex: string;
  badgeTextHex: string;
  deepLink: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationCenterResponseDto {
  unreadCount: number;
  totalCount: number;
  items: NotificationItemDto[];
}

// ============================================================================
// CSV / EXCEL REPORT GENERATOR (UTF-8 BOM FOR VIETNAMESE EXCEL COMPATIBILITY)
// ============================================================================

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildExecutiveAnalyticsCsv(dashboard: ExecutiveDashboardDto): string {
  const lines: string[] = [];
  lines.push('BAO CAO QUAN TRI CHUOI PAWFECT CARE CENTER');
  lines.push(
    [
      'Ky bao cao',
      dashboard.period,
      'Chi nhanh',
      dashboard.selectedBranchId || 'Toan chuoi',
      'Thoi gian xuat',
      dashboard.generatedAt,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  lines.push('');

  lines.push('1. TONG QUAN DOANH THU & VAN HANH');
  lines.push('Chi so,Gia tri');
  lines.push(`Tong doanh thu (VND),${dashboard.summary.totalRevenueVnd}`);
  lines.push(`Tang truong ky truoc (%),${dashboard.summary.revenueGrowthPercent}`);
  lines.push(`Doanh thu Spa & Grooming (VND),${dashboard.summary.spaRevenueVnd}`);
  lines.push(`Doanh thu Phong kham Thu y & Hotel (VND),${dashboard.summary.vetRevenueVnd}`);
  lines.push(`Doanh thu Smart Pet Shop (VND),${dashboard.summary.shopRevenueVnd}`);
  lines.push(`Dong tien thu truoc So tam Combo (VND),${dashboard.summary.comboUpfrontCashflowVnd}`);
  lines.push(`Ty le lap day khung gio Spa (%),${dashboard.summary.spaSlotOccupancyPercent}`);
  lines.push(`Diem danh gia trung binh (Sao),${dashboard.summary.averageStarRating}`);
  lines.push('');

  lines.push('2. SO SANH CAC CHI NHANH TRONG CHUOI');
  lines.push(
    'Ma CN,Ten chi nhanh,Tong doanh thu (VND),Spa (VND),Thu y (VND),Pet Shop (VND),Thu truoc Combo (VND),Lap day Spa (%),Danh gia TB',
  );
  for (const b of dashboard.branchComparison) {
    lines.push(
      [
        b.branchCode,
        b.branchName,
        b.totalRevenueVnd,
        b.spaVnd,
        b.vetVnd,
        b.shopVnd,
        b.comboCashflowVnd,
        b.occupancyPercent,
        b.avgRating,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  lines.push('');

  lines.push('3. BANG HIEU SUAT & HOA HONG NHAN SU (GROOMER & BAC SI)');
  lines.push(
    'Ho ten,Vai tro,Chuc danh,Chi nhanh,So ca hoan thanh,Doanh thu tao ra (VND),Ty le HH (%),Hoa hong tam tinh (VND),Sao TB,Luot danh gia',
  );
  for (const s of dashboard.staffKpis) {
    lines.push(
      [
        s.fullName,
        s.role,
        s.title,
        s.branchName,
        s.completedAppointments,
        s.revenueGeneratedVnd,
        s.commissionRatePercent,
        s.estimatedCommissionVnd,
        s.ratingAvg,
        s.ratingCount,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  lines.push('');

  lines.push('4. DANH SACH KHACH HANG LAU CHUA QUAY LAI (CHURN RISK)');
  lines.push('Khach hang,So dien thoai,Hang thanh vien,Thu cung,So ngay chua quay lai,Tong chi tieu (VND),Uu dai goi y');
  for (const c of dashboard.churnRiskCustomers) {
    lines.push(
      [
        c.fullName,
        c.phone,
        c.membershipTier,
        c.petNames.join(' / '),
        c.daysSinceLastVisit,
        c.lifetimeSpendVnd,
        c.suggestedWinbackOfferVi,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  return `\uFEFF${lines.join('\r\n')}`;
}
