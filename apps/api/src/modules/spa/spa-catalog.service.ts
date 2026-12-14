import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  AvailableTimeSlotDto,
  CoatLength,
  computeSpaQuoteForPet,
  GroomingStyleDto,
  PetSpecies,
  ServiceCategory,
  SpaQuoteResultDto,
  SpaServiceCatalogDto,
} from '@pawfect/shared';
import { PetSpecies as PrismaSpecies, ServiceCategory as PrismaCategory } from '@prisma/client';
import { LiveModulesAdapterService } from '../../common/live-center/live-modules-adapter.service';
import { PrismaService } from '../../common/prisma/prisma.service';

function parseHhMmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number(n));
  return (h || 0) * 60 + (m || 0);
}

function formatMinutesToHhMm(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

@Injectable()
export class SpaCatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly liveAdapter: LiveModulesAdapterService,
  ) {}

  async listSpaServices(): Promise<SpaServiceCatalogDto[]> {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.listSpaServices();
    }
    const services = await this.prisma.serviceCatalog.findMany({
      where: {
        isActive: true,
        category: {
          in: [PrismaCategory.SPA_BATH, PrismaCategory.SPA_GROOMING, PrismaCategory.SPA_ADDON],
        },
      },
      include: {
        priceTiers: {
          orderBy: { minWeightKg: 'asc' },
        },
      },
      orderBy: { basePriceVnd: 'asc' },
    });

    return services.map((s) => ({
      id: s.id,
      code: s.code,
      name: s.name,
      category: s.category as unknown as ServiceCategory,
      description: s.description,
      basePriceVnd: s.basePriceVnd,
      baseDurationMin: s.baseDurationMin,
      iconEmoji: s.iconEmoji,
      priceTiers: s.priceTiers.map((t) => ({
        id: t.id,
        species: t.species as unknown as PetSpecies,
        minWeightKg: t.minWeightKg,
        maxWeightKg: t.maxWeightKg,
        coatLength: (t.coatLength as unknown as CoatLength | null) ?? null,
        priceVnd: t.priceVnd,
        durationMin: t.durationMin,
      })),
    }));
  }

  async listLookbookStyles(species?: string): Promise<GroomingStyleDto[]> {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.listLookbookStyles(species);
    }
    const validSpecies =
      species === PetSpecies.DOG || species === PetSpecies.CAT
        ? (species as unknown as PrismaSpecies)
        : undefined;

    const styles = await this.prisma.groomingStyle.findMany({
      where: {
        isActive: true,
        ...(validSpecies ? { species: validSpecies } : {}),
      },
      orderBy: { name: 'asc' },
    });

    return styles.map((st) => ({
      id: st.id,
      code: st.code,
      name: st.name,
      species: st.species as unknown as PetSpecies,
      recommendedBreeds: st.recommendedBreeds,
      imageUrl: st.imageUrl,
      bladeFormulaSummary: st.bladeFormulaSummary,
      description: st.description,
    }));
  }

  async listBranchGroomers(branchId: string) {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.listBranchGroomers(branchId);
    }
    const profiles = await this.prisma.staffProfile.findMany({
      where: {
        branchId,
        user: { role: 'GROOMER', isActive: true },
      },
      include: {
        user: { select: { id: true, fullName: true, avatarUrl: true } },
      },
      orderBy: { ratingAvg: 'desc' },
    });

    return profiles.map((p) => ({
      userId: p.user.id,
      fullName: p.user.fullName,
      avatarUrl: p.user.avatarUrl,
      title: p.title,
      specialties: p.specialties,
      ratingAvg: p.ratingAvg,
      ratingCount: p.ratingCount,
    }));
  }

  /**
   * Báo giá tự động theo cân nặng & độ dài lông + Tìm slot trống theo công suất bồn/bàn cắt & lịch nghỉ thợ
   */
  async quoteAndFindAvailableSlots(params: {
    branchId: string;
    petId: string;
    serviceId: string;
    dateStr: string; // "YYYY-MM-DD"
  }): Promise<{
    quote: SpaQuoteResultDto;
    slots: AvailableTimeSlotDto[];
  }> {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(params.dateStr)) {
      throw new BadRequestException('Định dạng ngày phải là YYYY-MM-DD');
    }

    const [branch, pet, service] = await Promise.all([
      this.prisma.branch.findUnique({ where: { id: params.branchId } }),
      this.prisma.pet.findUnique({ where: { id: params.petId } }),
      this.prisma.serviceCatalog.findUnique({
        where: { id: params.serviceId },
        include: { priceTiers: true },
      }),
    ]);

    if (!branch || !branch.isActive) {
      throw new NotFoundException('Không tìm thấy chi nhánh hoạt động');
    }
    if (!pet) {
      throw new NotFoundException('Không tìm thấy hồ sơ thú cưng');
    }
    if (!service) {
      throw new NotFoundException('Không tìm thấy gói dịch vụ Spa');
    }

    const mappedService: Pick<SpaServiceCatalogDto, 'basePriceVnd' | 'baseDurationMin' | 'priceTiers'> = {
      basePriceVnd: service.basePriceVnd,
      baseDurationMin: service.baseDurationMin,
      priceTiers: service.priceTiers.map((t) => ({
        id: t.id,
        species: t.species as unknown as PetSpecies,
        minWeightKg: t.minWeightKg,
        maxWeightKg: t.maxWeightKg,
        coatLength: (t.coatLength as unknown as CoatLength | null) ?? null,
        priceVnd: t.priceVnd,
        durationMin: t.durationMin,
      })),
    };

    const quote = computeSpaQuoteForPet({
      species: pet.species as unknown as PetSpecies,
      weightKg: pet.weightKg,
      coatLength: pet.coatLength as unknown as CoatLength,
      service: mappedService,
    });

    const dayStart = new Date(`${params.dateStr}T00:00:00.000Z`);
    const dayEnd = new Date(`${params.dateStr}T23:59:59.999Z`);
    const dayOfWeek = new Date(`${params.dateStr}T12:00:00`).getDay();

    // Kiểm tra số lượng Groomer trực ngày hôm đó (trừ những thợ đang nghỉ phép StaffLeave)
    const [groomers, existingAppointments, happyHourRules] = await Promise.all([
      this.prisma.staffProfile.findMany({
        where: {
          branchId: branch.id,
          user: { role: 'GROOMER', isActive: true },
          leaves: {
            none: {
              isApproved: true,
              startDate: { lte: dayEnd },
              endDate: { gte: dayStart },
            },
          },
        },
      }),
      this.prisma.appointment.findMany({
        where: {
          branchId: branch.id,
          status: { notIn: ['CANCELLED', 'NO_SHOW'] },
          scheduledAt: { gte: dayStart, lte: dayEnd },
        },
        select: { scheduledAt: true, estimatedEndAt: true },
      }),
      this.prisma.happyHourRule.findMany({
        where: {
          isActive: true,
          OR: [{ branchId: null }, { branchId: branch.id }],
        },
      }),
    ]);

    const groomerCap = groomers.length > 0 ? groomers.length : branch.maxGroomingTables;
    const maxConcurrentCapacity = Math.max(
      1,
      Math.min(branch.maxBathTubs, branch.maxGroomingTables, groomerCap),
    );

    const openMin = parseHhMmToMinutes(branch.openTime);
    const closeMin = parseHhMmToMinutes(branch.closeTime);
    const lunchStartMin = branch.lunchStartTime ? parseHhMmToMinutes(branch.lunchStartTime) : null;
    const lunchEndMin = branch.lunchEndTime ? parseHhMmToMinutes(branch.lunchEndTime) : null;

    const slots: AvailableTimeSlotDto[] = [];

    for (
      let startMin = openMin;
      startMin + quote.estimatedDurationMin <= closeMin;
      startMin += 30
    ) {
      const endMin = startMin + quote.estimatedDurationMin;

      // Bỏ qua các khung giờ bắt đầu đúng trong giờ nghỉ trưa của chi nhánh (Rule 4.1.2)
      if (
        lunchStartMin !== null &&
        lunchEndMin !== null &&
        startMin >= lunchStartMin &&
        startMin < lunchEndMin
      ) {
        continue;
      }

      const timeLabel = formatMinutesToHhMm(startMin);
      const endTimeLabel = formatMinutesToHhMm(endMin);
      const slotStart = new Date(`${params.dateStr}T${timeLabel}:00`);
      const slotEnd = new Date(slotStart.getTime() + quote.estimatedDurationMin * 60_000);

      const overlapping = existingAppointments.filter(
        (appt) => appt.scheduledAt < slotEnd && appt.estimatedEndAt > slotStart,
      ).length;

      const remainingCapacity = maxConcurrentCapacity - overlapping;
      if (remainingCapacity <= 0) {
        continue;
      }

      // Kiểm tra quy tắc giảm giá Happy Hour
      const matchedRule = happyHourRules.find(
        (r) =>
          r.daysOfWeek.includes(dayOfWeek) &&
          r.appliesToCategories.includes(service.category) &&
          startMin >= parseHhMmToMinutes(r.startTime) &&
          startMin < parseHhMmToMinutes(r.endTime),
      );

      const discountPct = matchedRule ? matchedRule.discountPercent : 0;
      const discountVnd =
        discountPct > 0 ? Math.round((quote.quotedPriceVnd * discountPct) / 100 / 1000) * 1000 : 0;

      slots.push({
        startTimeIso: slotStart.toISOString(),
        timeLabel,
        endTimeLabel,
        remainingCapacity,
        isHappyHour: discountPct > 0,
        happyHourDiscountPercent: discountPct,
        originalPriceVnd: quote.quotedPriceVnd,
        finalPriceVnd: Math.max(0, quote.quotedPriceVnd - discountVnd),
      });
    }

    return { quote, slots };
  }
}
