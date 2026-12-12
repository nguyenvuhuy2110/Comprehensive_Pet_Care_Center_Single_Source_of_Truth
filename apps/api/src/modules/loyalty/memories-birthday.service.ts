import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  BirthdayBoxCardDto,
  GrowthMilestoneItemDto,
  PetAnnualWrappedDto,
  PetSpecies,
  UserRole,
} from '@pawfect/shared';
import { RequestUser } from '../../common/auth/auth.decorators';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class MemoriesBirthdayService {
  constructor(private readonly prisma: PrismaService) {}

  private async verifyFamilyOrStaff(user: RequestUser, petId: string) {
    const pet = await this.prisma.pet.findUnique({
      where: { id: petId },
      include: {
        coOwners: { where: { acceptedAt: { not: null }, userId: { not: null } } },
        weightLogs: { orderBy: { recordedAt: 'asc' } },
        vaccinations: { orderBy: { administeredAt: 'asc' } },
        appointments: {
          where: { status: 'COMPLETED' },
          include: {
            service: true,
            spaReportCard: true,
          },
          orderBy: { scheduledAt: 'asc' },
        },
        ordersForPet: {
          where: { status: 'COMPLETED' },
          include: {
            items: { include: { product: true } },
          },
        },
      },
    });

    if (!pet) {
      throw new NotFoundException('Không tìm thấy hồ sơ thú cưng');
    }

    if (
      user.role === UserRole.CUSTOMER &&
      pet.ownerId !== user.userId &&
      !pet.coOwners.some((c) => c.userId === user.userId)
    ) {
      throw new ForbiddenException('Bạn chỉ có thể xem Album kỷ niệm của bé nhà mình');
    }

    return pet;
  }

  /**
   * Tổng hợp "Album Hành Trình Lớn Khôn" & Thiệp tổng kết cuối năm "1 Năm Của Boss" (Pet Wrapped)
   */
  async getGrowthTimelineAndAnnualWrapped(
    user: RequestUser,
    petId: string,
    year?: number,
  ): Promise<{
    timeline: GrowthMilestoneItemDto[];
    wrapped: PetAnnualWrappedDto;
  }> {
    const pet = await this.verifyFamilyOrStaff(user, petId);
    const targetYear = year || new Date().getFullYear();

    const timeline: GrowthMilestoneItemDto[] = [];

    for (const w of pet.weightLogs) {
      timeline.push({
        id: `w-${w.id}`,
        dateIso: w.recordedAt.toISOString(),
        category: 'WEIGHT',
        titleVi: `Cột mốc cân nặng: ${w.weightKg} kg`,
        subtitleVi: w.note || 'Bé lớn khôn khỏe mạnh từng ngày!',
        emoji: '⚖️',
      });
    }

    for (const v of pet.vaccinations) {
      timeline.push({
        id: `vac-${v.id}`,
        dateIso: v.administeredAt.toISOString(),
        category: 'BRAVE_VACCINE',
        titleVi: `Dũng sĩ tiêm mũi ${v.vaccineName}`,
        subtitleVi: `Tại ${v.clinicBranchName || 'Pawfect Care Clinic'} — Ngoan không khóc tiếng nào!`,
        emoji: '🛡️',
      });
    }

    for (const appt of pet.appointments) {
      timeline.push({
        id: `spa-${appt.id}`,
        dateIso: appt.scheduledAt.toISOString(),
        category: 'SPA_MAKEOVER',
        titleVi: `Màn lột xác ${appt.service.name}`,
        subtitleVi: appt.spaReportCard
          ? `Phiếu Bé Ngoan 5 sao • Hương ${appt.spaReportCard.scentUsed}`
          : 'Thơm phức sạch bông tại Pawfect Spa!',
        emoji: '🌸',
      });
    }

    timeline.sort((a, b) => a.dateIso.localeCompare(b.dateIso));

    const startWeightKg = pet.weightLogs[0]?.weightKg ?? pet.weightKg;
    const weightDeltaKg = Number((pet.weightKg - startWeightKg).toFixed(2));

    const totalKibbleGrams = pet.ordersForPet.reduce((acc, ord) => {
      const orderGrams = ord.items.reduce(
        (s, it) => s + (it.product.packageWeightGrams ?? 0) * it.quantity,
        0,
      );
      return acc + orderGrams;
    }, 0);

    const totalKibbleKgChomped =
      totalKibbleGrams > 0
        ? Number((totalKibbleGrams / 1000).toFixed(1))
        : Number(((pet.weightKg * 20 * 365) / 1000).toFixed(1));

    const lastScent =
      [...pet.appointments]
        .reverse()
        .find((a) => a.spaReportCard?.scentUsed)?.spaReportCard?.scentUsed ||
      'Đào sữa ngọt ngào (Peach Milk)';

    const wrapped: PetAnnualWrappedDto = {
      petId: pet.id,
      petName: pet.name,
      species: pet.species as unknown as PetSpecies,
      breed: pet.breed,
      year: targetYear,
      totalSpaVisits: Math.max(pet.appointments.length, 1),
      startWeightKg,
      currentWeightKg: pet.weightKg,
      weightDeltaKg,
      vaccinesCompleted: pet.vaccinations.length,
      totalKibbleKgChomped,
      favoriteSpaScent: lastScent,
      bossTitleAwardVi:
        pet.species === 'CAT'
          ? 'Hoàng Thượng Chăm Chỉ Đi Spa Nhất Năm 👑'
          : 'Cục Bông Thơm Phức & Dũng Sĩ Ngoan Nhất Tiệm 🏆',
    };

    return { timeline, wrapped };
  }

  /**
   * Hộp Quà Sinh Nhật Cá Nhân Hóa (Birthday Pet Box) theo Loài & Kích Cỡ Bé
   */
  async getOrCreateBirthdayBox(user: RequestUser, petId: string): Promise<BirthdayBoxCardDto> {
    const pet = await this.verifyFamilyOrStaff(user, petId);
    const currentYear = new Date().getFullYear();

    const isCat = pet.species === 'CAT';
    const giftItemsSummary = isCat
      ? `Bánh sinh nhật pate cá hồi tươi + Cá bông nhồi cỏ mèo Catnip + 4 thanh súp CIAO`
      : `Bánh sinh nhật ức vịt không đường + Thú bông Croissant sột soạt (cỡ miệng ${pet.weightKg}kg) + Nơ cổ dự tiệc`;

    const expires = new Date();
    expires.setDate(expires.getDate() + 30);

    const offer = await this.prisma.birthdayBoxOffer.upsert({
      where: {
        petId_birthYear: {
          petId: pet.id,
          birthYear: currentYear,
        },
      },
      update: {},
      create: {
        petId: pet.id,
        birthYear: currentYear,
        boxTitle: `🎂 Hộp Quà Sinh Nhật Đặc Biệt Mừng Tuổi Mới Của ${pet.name}!`,
        giftItemsSummary,
        specialPriceVnd: 199000,
        freeBonusNote: 'Tặng kèm 1 suất Sục Bồn Sữa Thảo Dược Ozone trị giá 120.000đ khi đi tắm!',
        expiresAt: expires,
      },
    });

    return {
      id: offer.id,
      petId: pet.id,
      petName: pet.name,
      petSpecies: pet.species as unknown as PetSpecies,
      birthYear: offer.birthYear,
      boxTitle: offer.boxTitle,
      giftItemsSummary: offer.giftItemsSummary,
      specialPriceVnd: offer.specialPriceVnd,
      freeBonusNote: offer.freeBonusNote,
      isClaimed: offer.isClaimed,
      expiresAt: offer.expiresAt.toISOString(),
    };
  }

  async claimBirthdayBox(user: RequestUser, offerId: string): Promise<BirthdayBoxCardDto> {
    const existing = await this.prisma.birthdayBoxOffer.findUnique({
      where: { id: offerId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy hộp quà sinh nhật này');
    }
    await this.verifyFamilyOrStaff(user, existing.petId);

    await this.prisma.birthdayBoxOffer.update({
      where: { id: offerId },
      data: { isClaimed: true },
    });

    return this.getOrCreateBirthdayBox(user, existing.petId);
  }
}
