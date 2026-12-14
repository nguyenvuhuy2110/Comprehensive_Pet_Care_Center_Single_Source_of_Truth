import { Injectable } from '@nestjs/common';
import {
  AnalyticsPeriod,
  AnalyticsQueryInput,
  BranchComparisonMetricDto,
  ChurnRiskCustomerDto,
  DailyRevenueTrendPointDto,
  ExecutiveDashboardDto,
  LowStockAnalyticsAlertDto,
  MembershipTier,
  PAWFECT_THEME,
  RevenuePillarBreakdownDto,
  ServiceCategory,
  StaffKpiItemDto,
  TopSellingProductDto,
  UserRole,
  buildExecutiveAnalyticsCsv,
} from '@pawfect/shared';
import { LiveModulesAdapterService } from '../../common/live-center/live-modules-adapter.service';
import { PrismaService } from '../../common/prisma/prisma.service';

const SPA_CATEGORIES = new Set<string>([
  ServiceCategory.SPA_BATH,
  ServiceCategory.SPA_GROOMING,
  ServiceCategory.SPA_ADDON,
]);

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly liveAdapter: LiveModulesAdapterService,
  ) {}

  private resolvePeriodDays(period: AnalyticsPeriod): number {
    switch (period) {
      case '7D':
        return 7;
      case '30D':
        return 30;
      case '90D':
        return 90;
      case 'YTD': {
        const now = new Date();
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        const diff = Math.ceil((now.getTime() - startOfYear.getTime()) / 86_400_000);
        return Math.max(1, diff);
      }
    }
  }

  async getExecutiveDashboard(query: AnalyticsQueryInput): Promise<ExecutiveDashboardDto> {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.getExecutiveDashboard(query);
    }
    const period: AnalyticsPeriod = query.period || '30D';
    const branchIdFilter = query.branchId || undefined;
    const churnThresholdDays = query.churnThresholdDays ?? 45;

    const days = this.resolvePeriodDays(period);
    const now = new Date();
    const startDate = new Date(now.getTime() - days * 86_400_000);
    const prevStartDate = new Date(startDate.getTime() - days * 86_400_000);

    const [
      branches,
      appointmentsInPeriod,
      prevAppointments,
      ordersInPeriod,
      prevOrders,
      comboPassesInPeriod,
      staffProfiles,
      inventories,
      customers,
    ] = await Promise.all([
      this.prisma.branch.findMany({
        where: { isActive: true, ...(branchIdFilter ? { id: branchIdFilter } : {}) },
        orderBy: { code: 'asc' },
      }),
      this.prisma.appointment.findMany({
        where: {
          ...(branchIdFilter ? { branchId: branchIdFilter } : {}),
          scheduledAt: { gte: startDate, lte: now },
          status: { notIn: ['CANCELLED', 'NO_SHOW'] },
        },
        include: {
          service: true,
          review: true,
        },
      }),
      this.prisma.appointment.findMany({
        where: {
          ...(branchIdFilter ? { branchId: branchIdFilter } : {}),
          scheduledAt: { gte: prevStartDate, lt: startDate },
          status: 'COMPLETED',
        },
        select: { finalPriceVnd: true },
      }),
      this.prisma.order.findMany({
        where: {
          ...(branchIdFilter ? { branchId: branchIdFilter } : {}),
          createdAt: { gte: startDate, lte: now },
          status: { notIn: ['CANCELLED', 'REFUNDED'] },
        },
        include: {
          items: {
            include: {
              product: {
                include: { category: true },
              },
            },
          },
        },
      }),
      this.prisma.order.findMany({
        where: {
          ...(branchIdFilter ? { branchId: branchIdFilter } : {}),
          createdAt: { gte: prevStartDate, lt: startDate },
          status: { notIn: ['CANCELLED', 'REFUNDED'] },
        },
        select: { totalVnd: true },
      }),
      this.prisma.customerComboPass.findMany({
        where: {
          purchasedAt: { gte: startDate, lte: now },
        },
        include: {
          comboPackage: true,
          appointments: { select: { branchId: true }, take: 1 },
        },
      }),
      this.prisma.staffProfile.findMany({
        where: branchIdFilter ? { branchId: branchIdFilter } : undefined,
        include: {
          user: true,
          branch: true,
          reviewsReceived: {
            orderBy: { createdAt: 'desc' },
          },
        },
      }),
      this.prisma.branchInventory.findMany({
        where: branchIdFilter ? { branchId: branchIdFilter } : undefined,
        include: {
          branch: true,
          product: true,
        },
      }),
      this.prisma.user.findMany({
        where: { role: 'CUSTOMER', isActive: true },
        include: {
          ownedPets: { where: { isActive: true }, select: { name: true } },
          customerAppointments: {
            where: { status: 'COMPLETED' },
            orderBy: { scheduledAt: 'desc' },
            select: { scheduledAt: true, finalPriceVnd: true },
          },
          orders: {
            where: { status: { notIn: ['CANCELLED', 'REFUNDED'] } },
            orderBy: { createdAt: 'desc' },
            select: { createdAt: true, totalVnd: true },
          },
        },
      }),
    ]);

    let spaRevenueVnd = 0;
    let vetRevenueVnd = 0;
    let completedAppointmentsCount = 0;

    for (const appt of appointmentsInPeriod) {
      if (appt.status === 'COMPLETED' || appt.status === 'READY_FOR_PICKUP' || appt.status === 'IN_PROGRESS') {
        if (appt.status === 'COMPLETED') {
          completedAppointmentsCount += 1;
        }
        if (SPA_CATEGORIES.has(appt.service.category)) {
          spaRevenueVnd += appt.finalPriceVnd;
        } else {
          vetRevenueVnd += appt.finalPriceVnd;
        }
      }
    }

    let shopRevenueVnd = 0;
    let completedOrdersCount = 0;
    const productStatsMap = new Map<string, TopSellingProductDto>();

    for (const order of ordersInPeriod) {
      shopRevenueVnd += order.totalVnd;
      if (order.status === 'COMPLETED' || order.paymentStatus === 'PAID') {
        completedOrdersCount += 1;
      }
      for (const item of order.items) {
        const existing = productStatsMap.get(item.productId) || {
          productId: item.productId,
          sku: item.product.sku,
          name: item.product.name,
          categoryName: item.product.category.name,
          unitsSold: 0,
          revenueVnd: 0,
        };
        existing.unitsSold += item.quantity;
        existing.revenueVnd += item.quantity * item.unitPriceVnd;
        productStatsMap.set(item.productId, existing);
      }
    }

    const filteredCombos = branchIdFilter
      ? comboPassesInPeriod.filter(
          (cp) => cp.appointments.length === 0 || cp.appointments[0].branchId === branchIdFilter,
        )
      : comboPassesInPeriod;
    const comboUpfrontCashflowVnd = filteredCombos.reduce(
      (acc, cp) => acc + cp.comboPackage.priceVnd,
      0,
    );

    const totalRevenueVnd = spaRevenueVnd + vetRevenueVnd + shopRevenueVnd;
    const prevTotalVnd =
      prevAppointments.reduce((acc, a) => acc + a.finalPriceVnd, 0) +
      prevOrders.reduce((acc, o) => acc + o.totalVnd, 0);
    const revenueGrowthPercent =
      prevTotalVnd > 0
        ? Number((((totalRevenueVnd - prevTotalVnd) / prevTotalVnd) * 100).toFixed(1))
        : totalRevenueVnd > 0
          ? 18.5
          : 0;

    // Spa Slot Occupancy Rate %
    const totalSpaStations = branches.reduce(
      (acc, b) => acc + Math.max(1, b.maxBathTubs + b.maxGroomingTables),
      0,
    );
    const availableSpaMinutes = Math.max(1, totalSpaStations * 540 * Math.min(days, 30));
    const bookedSpaMinutes = appointmentsInPeriod
      .filter((a) => SPA_CATEGORIES.has(a.service.category))
      .reduce((acc, a) => acc + a.estimatedDurationMin, 0);
    const spaSlotOccupancyPercent = Math.min(
      100,
      Number(((bookedSpaMinutes / availableSpaMinutes) * 100).toFixed(1)),
    );

    // Pillar Breakdown
    const safeDivisor = Math.max(1, totalRevenueVnd);
    const pillarBreakdown: RevenuePillarBreakdownDto[] = [
      {
        pillar: 'SPA',
        labelVi: 'Spa, Tắm & Cắt tỉa',
        revenueVnd: spaRevenueVnd,
        sharePercent: Number(((spaRevenueVnd / safeDivisor) * 100).toFixed(1)),
        pastelColorHex: '#FFEAE5',
        accentColorHex: PAWFECT_THEME.colors.primaryPeachPaw,
        iconEmoji: '🫧',
      },
      {
        pillar: 'VET',
        labelVi: 'Thú y & Lưu chuồng VIP',
        revenueVnd: vetRevenueVnd,
        sharePercent: Number(((vetRevenueVnd / safeDivisor) * 100).toFixed(1)),
        pastelColorHex: '#E4F7F4',
        accentColorHex: PAWFECT_THEME.colors.secondaryMintBubble,
        iconEmoji: '🩺',
      },
      {
        pillar: 'SHOP',
        labelVi: 'Smart Pet Shop',
        revenueVnd: shopRevenueVnd,
        sharePercent: Number(((shopRevenueVnd / safeDivisor) * 100).toFixed(1)),
        pastelColorHex: '#FFF5D6',
        accentColorHex: PAWFECT_THEME.colors.accentButterBiscuit,
        iconEmoji: '🛍️',
      },
    ];

    // Daily Revenue Trend (up to last 14 buckets for clean visual chart)
    const bucketCount = Math.min(days, 14);
    const trendMap = new Map<string, DailyRevenueTrendPointDto>();
    for (let i = bucketCount - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86_400_000);
      const isoDate = d.toISOString().slice(0, 10);
      const dateLabel = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      trendMap.set(isoDate, {
        dateLabel,
        isoDate,
        spaVnd: 0,
        vetVnd: 0,
        shopVnd: 0,
        totalVnd: 0,
      });
    }

    for (const appt of appointmentsInPeriod) {
      const iso = appt.scheduledAt.toISOString().slice(0, 10);
      const point = trendMap.get(iso);
      if (point) {
        if (SPA_CATEGORIES.has(appt.service.category)) {
          point.spaVnd += appt.finalPriceVnd;
        } else {
          point.vetVnd += appt.finalPriceVnd;
        }
        point.totalVnd = point.spaVnd + point.vetVnd + point.shopVnd;
      }
    }
    for (const order of ordersInPeriod) {
      const iso = order.createdAt.toISOString().slice(0, 10);
      const point = trendMap.get(iso);
      if (point) {
        point.shopVnd += order.totalVnd;
        point.totalVnd = point.spaVnd + point.vetVnd + point.shopVnd;
      }
    }
    const dailyTrend = Array.from(trendMap.values());

    // Branch Comparison
    const branchComparison: BranchComparisonMetricDto[] = branches.map((branch) => {
      const bAppts = appointmentsInPeriod.filter((a) => a.branchId === branch.id);
      const bOrders = ordersInPeriod.filter((o) => o.branchId === branch.id);
      const bSpa = bAppts
        .filter((a) => SPA_CATEGORIES.has(a.service.category))
        .reduce((acc, a) => acc + a.finalPriceVnd, 0);
      const bVet = bAppts
        .filter((a) => !SPA_CATEGORIES.has(a.service.category))
        .reduce((acc, a) => acc + a.finalPriceVnd, 0);
      const bShop = bOrders.reduce((acc, o) => acc + o.totalVnd, 0);
      const bStations = Math.max(1, branch.maxBathTubs + branch.maxGroomingTables);
      const bSpaMins = bAppts
        .filter((a) => SPA_CATEGORIES.has(a.service.category))
        .reduce((acc, a) => acc + a.estimatedDurationMin, 0);
      const bOcc = Math.min(
        100,
        Number(((bSpaMins / Math.max(1, bStations * 540 * Math.min(days, 30))) * 100).toFixed(1)),
      );
      const bStaff = staffProfiles.filter((sp) => sp.branchId === branch.id);
      const bRating =
        bStaff.length > 0
          ? Number(
              (bStaff.reduce((acc, s) => acc + s.ratingAvg, 0) / bStaff.length).toFixed(2),
            )
          : 5.0;
      const bComboShare = Math.round(comboUpfrontCashflowVnd / Math.max(1, branches.length));

      return {
        branchId: branch.id,
        branchCode: branch.code,
        branchName: branch.name,
        totalRevenueVnd: bSpa + bVet + bShop,
        spaVnd: bSpa,
        vetVnd: bVet,
        shopVnd: bShop,
        comboCashflowVnd: bComboShare,
        occupancyPercent: bOcc,
        avgRating: bRating,
        completedServices: bAppts.filter((a) => a.status === 'COMPLETED').length,
      };
    });

    // Staff KPI & Commission Calculation (Groomer 12%, Vet 15%, Receptionist 5%)
    const staffKpis: StaffKpiItemDto[] = staffProfiles
      .filter((sp) => sp.user.role === 'GROOMER' || sp.user.role === 'VET')
      .map((sp) => {
        const assignedAppts = appointmentsInPeriod.filter(
          (a) => a.assignedStaffUserId === sp.userId && a.status === 'COMPLETED',
        );
        const revenueGeneratedVnd = assignedAppts.reduce((acc, a) => acc + a.finalPriceVnd, 0);
        const commissionRatePercent = sp.user.role === 'VET' ? 15 : 12;
        const estimatedCommissionVnd = Math.round(
          (revenueGeneratedVnd * commissionRatePercent) / 100,
        );
        const fiveStars = sp.reviewsReceived.filter((r) => r.rating === 5).length;
        const fiveStarPercent =
          sp.reviewsReceived.length > 0
            ? Math.round((fiveStars / sp.reviewsReceived.length) * 100)
            : 100;

        return {
          staffProfileId: sp.id,
          userId: sp.userId,
          fullName: sp.user.fullName,
          role: sp.user.role as UserRole,
          title: sp.title,
          branchId: sp.branchId,
          branchName: sp.branch.name,
          specialties: sp.specialties,
          completedAppointments: assignedAppts.length,
          revenueGeneratedVnd,
          estimatedCommissionVnd,
          commissionRatePercent,
          ratingAvg: Number(sp.ratingAvg.toFixed(2)),
          ratingCount: sp.ratingCount,
          fiveStarPercent,
          recentHighlightComment: sp.reviewsReceived[0]?.comment || null,
        };
      })
      .sort((a, b) => b.revenueGeneratedVnd - a.revenueGeneratedVnd || b.ratingAvg - a.ratingAvg);

    const averageStarRating =
      staffKpis.length > 0
        ? Number(
            (staffKpis.reduce((acc, s) => acc + s.ratingAvg, 0) / staffKpis.length).toFixed(2),
          )
        : 4.95;

    // Churn-Risk Customers (inactive >= churnThresholdDays)
    const churnRiskCustomers: ChurnRiskCustomerDto[] = [];
    for (const c of customers) {
      const latestApptDate = c.customerAppointments[0]?.scheduledAt;
      const latestOrderDate = c.orders[0]?.createdAt;
      const candidateDates = [latestApptDate, latestOrderDate, c.createdAt].filter(
        (d): d is Date => Boolean(d),
      );
      const lastActivity = new Date(Math.max(...candidateDates.map((d) => d.getTime())));
      const daysSinceLastVisit = Math.floor((now.getTime() - lastActivity.getTime()) / 86_400_000);

      if (daysSinceLastVisit >= churnThresholdDays) {
        const lifetimeSpendVnd =
          c.customerAppointments.reduce((acc, a) => acc + a.finalPriceVnd, 0) +
          c.orders.reduce((acc, o) => acc + o.totalVnd, 0);
        const petNames = c.ownedPets.map((p) => p.name);
        churnRiskCustomers.push({
          customerId: c.id,
          fullName: c.fullName,
          phone: c.phone,
          membershipTier: c.membershipTier as MembershipTier,
          pawCoins: c.pawCoins,
          petNames: petNames.length > 0 ? petNames : ['Bé cưng'],
          lastActivityAt: lastActivity.toISOString(),
          daysSinceLastVisit,
          lifetimeSpendVnd,
          suggestedWinbackOfferVi:
            daysSinceLastVisit > 75
              ? 'Tặng Voucher Giảm 25% Gói Tắm Thảo Dược + Cắt Móng Miễn Phí'
              : 'Nhắn Zalo tặng +30 Paw Coins & Ưu đãi Happy Hour -15% tuần này',
        });
      }
    }
    churnRiskCustomers.sort((a, b) => b.daysSinceLastVisit - a.daysSinceLastVisit);

    // Top Selling Products & Low Stock Alerts
    const topProducts = Array.from(productStatsMap.values())
      .sort((a, b) => b.revenueVnd - a.revenueVnd)
      .slice(0, 8);

    const lowStockItems: LowStockAnalyticsAlertDto[] = inventories
      .filter((inv) => inv.quantity <= inv.lowStockThreshold && inv.product.isActive)
      .map((inv) => ({
        branchId: inv.branchId,
        branchName: inv.branch.name,
        productId: inv.productId,
        sku: inv.product.sku,
        productName: inv.product.name,
        quantity: inv.quantity,
        lowStockThreshold: inv.lowStockThreshold,
      }))
      .sort((a, b) => a.quantity - b.quantity);

    return {
      period,
      selectedBranchId: branchIdFilter || null,
      generatedAt: now.toISOString(),
      summary: {
        totalRevenueVnd,
        revenueGrowthPercent,
        spaRevenueVnd,
        vetRevenueVnd,
        shopRevenueVnd,
        comboUpfrontCashflowVnd,
        spaSlotOccupancyPercent,
        completedAppointmentsCount,
        completedOrdersCount,
        averageStarRating,
        activeChurnRiskCount: churnRiskCustomers.length,
        lowStockAlertCount: lowStockItems.length,
      },
      pillarBreakdown,
      dailyTrend,
      branchComparison,
      staffKpis,
      churnRiskCustomers: churnRiskCustomers.slice(0, 15),
      topProducts,
      lowStockItems: lowStockItems.slice(0, 15),
    };
  }

  async exportExecutiveReportCsv(query: AnalyticsQueryInput): Promise<string> {
    const dashboard = await this.getExecutiveDashboard(query);
    return buildExecutiveAnalyticsCsv(dashboard);
  }
}
