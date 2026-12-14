import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  AdvanceSpaStageInput,
  AppointmentStatus,
  BUSINESS_RULES,
  CoatLength,
  computeSpaQuoteForPet,
  CreateSpaBookingInput,
  IssueSpaReportCardInput,
  maskCustomerPhoneForRole,
  PetSpecies,
  PreCheckFlag,
  SaveGroomingFormulaInput,
  SPA_STAGE_TIMELINE,
  SpaAppointmentCardDto,
  SpaStage,
  SubmitSpaPreCheckInput,
  UserRole,
} from '@pawfect/shared';
import {
  AppointmentStatus as PrismaAppointmentStatus,
  PawCoinTxType as PrismaCoinTxType,
  PreCheckFlag as PrismaPreCheckFlag,
  SpaStage as PrismaSpaStage,
} from '@prisma/client';
import { randomBytes } from 'crypto';
import { RequestUser } from '../../common/auth/auth.decorators';
import { LiveModulesAdapterService } from '../../common/live-center/live-modules-adapter.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SpaTrackerGateway } from './spa-tracker.gateway';

@Injectable()
export class SpaOperationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: SpaTrackerGateway,
    @Optional() private readonly liveAdapter?: LiveModulesAdapterService,
  ) {}

  private isStaff(role: UserRole): boolean {
    return role !== UserRole.CUSTOMER;
  }

  private resolveScopedBranchId(user: RequestUser, requestedBranchId?: string): string | undefined {
    if (this.isStaff(user.role) && user.role !== UserRole.ADMIN && user.branchId) {
      return user.branchId;
    }
    return requestedBranchId;
  }

  private assertBranchWriteAccess(user: RequestUser, targetBranchId: string): void {
    if (
      this.isStaff(user.role) &&
      user.role !== UserRole.ADMIN &&
      user.branchId &&
      user.branchId !== targetBranchId
    ) {
      throw new ForbiddenException(
        'Tài khoản nhân sự chỉ được phép thao tác trên lịch hẹn thuộc đúng cơ sở công tác của mình',
      );
    }
  }

  private readonly appointmentInclude = {
    branch: { select: { id: true, name: true } },
    customer: { select: { id: true, fullName: true, phone: true } },
    pet: {
      include: {
        coOwners: {
          where: { acceptedAt: { not: null }, userId: { not: null } },
          select: { userId: true },
        },
        groomingFormula: {
          include: { preferredStyle: { select: { name: true } } },
        },
        internalNotes: {
          include: { author: { select: { fullName: true } } },
          orderBy: [{ isPinned: 'desc' as const }, { createdAt: 'desc' as const }],
        },
      },
    },
    service: { select: { id: true, name: true, iconEmoji: true, category: true } },
    assignedStaff: { select: { id: true, fullName: true } },
    groomingStyle: { select: { id: true, name: true } },
    preCheck: true,
    trackingSteps: { orderBy: { completedAt: 'asc' as const } },
    spaReportCard: true,
  };

  async createSpaBooking(
    user: RequestUser,
    input: CreateSpaBookingInput,
  ): Promise<SpaAppointmentCardDto> {
    const [branch, pet, service] = await Promise.all([
      this.prisma.branch.findUnique({ where: { id: input.branchId } }),
      this.prisma.pet.findUnique({
        where: { id: input.petId },
        include: {
          coOwners: { where: { acceptedAt: { not: null }, userId: { not: null } } },
          groomingFormula: true,
        },
      }),
      this.prisma.serviceCatalog.findUnique({
        where: { id: input.serviceId },
        include: { priceTiers: true },
      }),
    ]);

    if (!branch || !branch.isActive) {
      throw new NotFoundException('Chi nhánh không tồn tại hoặc tạm ngưng nhận lịch');
    }
    if (!pet || !pet.isActive) {
      throw new NotFoundException('Không tìm thấy hồ sơ thú cưng');
    }
    if (!service) {
      throw new NotFoundException('Không tìm thấy gói dịch vụ Spa');
    }

    const staffMode = this.isStaff(user.role);
    if (!staffMode) {
      const canBook =
        pet.ownerId === user.userId || pet.coOwners.some((c) => c.userId === user.userId);
      if (!canBook) {
        throw new ForbiddenException('Bạn chỉ có thể đặt lịch cho thú cưng của gia đình mình');
      }
    }

    const quote = computeSpaQuoteForPet({
      species: pet.species as unknown as PetSpecies,
      weightKg: pet.weightKg,
      coatLength: pet.coatLength as unknown as CoatLength,
      service: {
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
      },
    });

    const scheduledAt = new Date(input.scheduledAt);
    const estimatedEndAt = new Date(scheduledAt.getTime() + quote.estimatedDurationMin * 60_000);

    // Áp dụng tự động khuyến mãi Happy Hour nếu khung giờ trùng khớp
    const hhRules = await this.prisma.happyHourRule.findMany({
      where: {
        isActive: true,
        OR: [{ branchId: null }, { branchId: branch.id }],
      },
    });
    const hhmm = `${String(scheduledAt.getHours()).padStart(2, '0')}:${String(scheduledAt.getMinutes()).padStart(2, '0')}`;
    const matchedHh = hhRules.find(
      (r) =>
        r.daysOfWeek.includes(scheduledAt.getDay()) &&
        r.appliesToCategories.includes(service.category) &&
        hhmm >= r.startTime &&
        hhmm < r.endTime,
    );

    const happyHourDiscountVnd = matchedHh
      ? Math.round((quote.quotedPriceVnd * matchedHh.discountPercent) / 100 / 1000) * 1000
      : 0;
    const finalPriceVnd = Math.max(0, quote.quotedPriceVnd - happyHourDiscountVnd);

    const resolvedStyleId =
      input.groomingStyleId ||
      (input.useSavedFormula ? pet.groomingFormula?.preferredStyleId ?? null : null);

    const dateTag = scheduledAt.toISOString().slice(0, 10).replace(/-/g, '');
    const bookingCode = `SPA-${dateTag}-${randomBytes(2).toString('hex').toUpperCase()}`;

    const created = await this.prisma.appointment.create({
      data: {
        bookingCode,
        branchId: branch.id,
        customerId: staffMode ? pet.ownerId : user.userId,
        petId: pet.id,
        serviceId: service.id,
        assignedStaffUserId: input.assignedStaffUserId ?? null,
        groomingStyleId: resolvedStyleId,
        scheduledAt,
        estimatedEndAt,
        estimatedDurationMin: quote.estimatedDurationMin,
        status: PrismaAppointmentStatus.CONFIRMED,
        originalPriceVnd: quote.quotedPriceVnd,
        happyHourDiscountVnd,
        finalPriceVnd,
        customerNote: input.customerNote ?? null,
      },
      include: this.appointmentInclude,
    });

    await this.notifyPetFamily(
      pet.ownerId,
      pet.coOwners.map((c) => c.userId!),
      `🐾 Đã đặt lịch Spa cho bé ${pet.name}!`,
      `Mã lịch ${bookingCode} tại ${branch.name} (${quote.estimatedDurationMin} phút). Chúng mình đã sẵn sàng đón bé!`,
      'SPA_BOOKING_CONFIRMED',
    );

    return this.mapAppointmentDto(created, staffMode);
  }

  async listSpaAppointments(
    user: RequestUser,
    filters: {
      branchId?: string;
      date?: string;
      status?: string;
      assignedStaffUserId?: string;
    },
  ): Promise<SpaAppointmentCardDto[]> {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      return this.liveAdapter.listSpaAppointments(user, filters.branchId);
    }
    const staffMode = this.isStaff(user.role);
    const dayRange =
      filters.date && /^\d{4}-\d{2}-\d{2}$/.test(filters.date)
        ? {
            gte: new Date(`${filters.date}T00:00:00.000Z`),
            lte: new Date(`${filters.date}T23:59:59.999Z`),
          }
        : undefined;

    const scopedBranchId = this.resolveScopedBranchId(user, filters.branchId);
    const enforceGroomerOwnQueue =
      user.role === UserRole.GROOMER && filters.assignedStaffUserId === 'MINE';

    const list = await this.prisma.appointment.findMany({
      where: {
        service: {
          category: { in: ['SPA_BATH', 'SPA_GROOMING', 'SPA_ADDON'] },
        },
        ...(scopedBranchId ? { branchId: scopedBranchId } : {}),
        ...(dayRange ? { scheduledAt: dayRange } : {}),
        ...(enforceGroomerOwnQueue
          ? { OR: [{ assignedStaffUserId: user.userId }, { assignedStaffUserId: null }] }
          : filters.assignedStaffUserId
            ? { assignedStaffUserId: filters.assignedStaffUserId }
            : {}),
        ...(filters.status
          ? { status: filters.status as PrismaAppointmentStatus }
          : {}),
        ...(staffMode
          ? {}
          : {
              OR: [
                { customerId: user.userId },
                { pet: { ownerId: user.userId } },
                {
                  pet: {
                    coOwners: {
                      some: { userId: user.userId, acceptedAt: { not: null } },
                    },
                  },
                },
              ],
            }),
      },
      include: this.appointmentInclude,
      orderBy: { scheduledAt: 'asc' },
    });

    return list.map((item) => this.mapAppointmentDto(item, staffMode, user.role));
  }

  async getAppointmentDetail(
    user: RequestUser,
    appointmentId: string,
  ): Promise<SpaAppointmentCardDto> {
    const staffMode = this.isStaff(user.role);
    const appt = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: this.appointmentInclude,
    });

    if (!appt) {
      throw new NotFoundException('Không tìm thấy lịch hẹn Spa');
    }

    if (!staffMode) {
      const allowed =
        appt.customerId === user.userId ||
        appt.pet.ownerId === user.userId ||
        appt.pet.coOwners.some((c) => c.userId === user.userId);
      if (!allowed) {
        throw new ForbiddenException('Bạn không có quyền xem lịch hẹn của gia đình khác');
      }
    }

    if (staffMode) {
      this.assertBranchWriteAccess(user, appt.branchId);
    }

    return this.mapAppointmentDto(appt, staffMode, user.role);
  }

  /**
   * Đổi giờ / điều phối thợ (Rule 4.1.1: Khách tự đổi miễn phí trước >= 2 tiếng; Lễ tân đổi mọi lúc)
   */
  async rescheduleBooking(
    user: RequestUser,
    appointmentId: string,
    scheduledAtIso: string,
    assignedStaffUserId?: string | null,
  ): Promise<SpaAppointmentCardDto> {
    const appt = await this.getAppointmentDetail(user, appointmentId);
    const staffMode = this.isStaff(user.role);

    if (!staffMode) {
      const hoursLeft =
        (new Date(appt.scheduledAt).getTime() - Date.now()) / (1000 * 60 * 60);
      if (hoursLeft < BUSINESS_RULES.FREE_CANCEL_HOURS_BEFORE) {
        throw new BadRequestException(
          `Chỉ có thể tự đổi lịch trên App trước giờ hẹn ít nhất ${BUSINESS_RULES.FREE_CANCEL_HOURS_BEFORE} tiếng. Vui lòng gọi lễ tân để được hỗ trợ nhé!`,
        );
      }
    }

    const newStart = new Date(scheduledAtIso);
    const newEnd = new Date(newStart.getTime() + appt.estimatedDurationMin * 60_000);

    const updated = await this.prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        scheduledAt: newStart,
        estimatedEndAt: newEnd,
        ...(assignedStaffUserId !== undefined ? { assignedStaffUserId } : {}),
      },
      include: this.appointmentInclude,
    });

    return this.mapAppointmentDto(updated, staffMode);
  }

  /**
   * Hủy lịch & hoàn trả lượt Sổ tắm Combo nếu đã trừ (Rule 4.1.1)
   */
  async cancelBooking(
    user: RequestUser,
    appointmentId: string,
    reason: string,
  ): Promise<SpaAppointmentCardDto> {
    const appt = await this.getAppointmentDetail(user, appointmentId);
    const staffMode = this.isStaff(user.role);

    if (!staffMode) {
      const hoursLeft =
        (new Date(appt.scheduledAt).getTime() - Date.now()) / (1000 * 60 * 60);
      if (hoursLeft < BUSINESS_RULES.FREE_CANCEL_HOURS_BEFORE) {
        throw new BadRequestException(
          `Lịch hẹn còn dưới ${BUSINESS_RULES.FREE_CANCEL_HOURS_BEFORE} tiếng không thể tự hủy trên App. Vui lòng liên hệ lễ tân cơ sở nhé!`,
        );
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const usage = await tx.comboUsageLog.findUnique({
        where: { appointmentId },
      });

      if (usage && usage.action === 'REDEEM_STAMP') {
        await tx.customerComboPass.update({
          where: { id: usage.comboPassId },
          data: { usedSessions: { decrement: 1 } },
        });
        await tx.comboUsageLog.update({
          where: { id: usage.id },
          data: { action: 'REFUND_CANCEL' },
        });
      }

      return tx.appointment.update({
        where: { id: appointmentId },
        data: {
          status: PrismaAppointmentStatus.CANCELLED,
          cancelReason: reason,
        },
        include: this.appointmentInclude,
      });
    });

    return this.mapAppointmentDto(updated, staffMode);
  }

  // --------------------------------------------------------------------------
  // 1. BIÊN BẢN KIỂM TRA DA/LÔNG 30 GIÂY TRƯỚC SPA & CHUYỂN KHÁM BÁC SĨ NHANH
  // --------------------------------------------------------------------------

  async submitPreCheck(
    staffUser: RequestUser,
    appointmentId: string,
    input: SubmitSpaPreCheckInput,
  ): Promise<SpaAppointmentCardDto> {
    const existing = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        pet: {
          include: {
            coOwners: { where: { acceptedAt: { not: null }, userId: { not: null } } },
          },
        },
      },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy lịch hẹn Spa');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.spaPreCheck.upsert({
        where: { appointmentId },
        update: {
          flags: input.flags as unknown as PrismaPreCheckFlag[],
          photoUrls: input.photoUrls,
          staffNote: input.staffNote ?? null,
          referToVet: input.referToVet,
        },
        create: {
          appointmentId,
          flags: input.flags as unknown as PrismaPreCheckFlag[],
          photoUrls: input.photoUrls,
          staffNote: input.staffNote ?? null,
          referToVet: input.referToVet,
        },
      });

      await tx.spaTrackingStep.upsert({
        where: {
          appointmentId_stage: {
            appointmentId,
            stage: PrismaSpaStage.CHECKED_IN,
          },
        },
        update: { note: input.staffNote ?? 'Đã kiểm tra da lông 30s an toàn' },
        create: {
          appointmentId,
          stage: PrismaSpaStage.CHECKED_IN,
          note: input.staffNote ?? 'Đã kiểm tra da lông 30s an toàn',
          beforeImageUrl: input.photoUrls[0] ?? null,
        },
      });

      return tx.appointment.update({
        where: { id: appointmentId },
        data: {
          status: PrismaAppointmentStatus.CHECKED_IN,
          currentSpaStage: PrismaSpaStage.CHECKED_IN,
          checkedInAt: existing.checkedInAt ?? new Date(),
        },
        include: this.appointmentInclude,
      });
    });

    const vetAlertSuffix = input.referToVet
      ? ' ⚠️ Cô Groomer phát hiện dấu hiệu da/tai cần Bác sĩ Thú y kiểm tra thêm!'
      : ' Mời Ba Mẹ bấm xác nhận 1 chạm trên App nhé!';

    await this.notifyPetFamily(
      existing.pet.ownerId,
      existing.pet.coOwners.map((c) => c.userId!),
      `📋 Biên bản 30s trước tắm của bé ${existing.pet.name}`,
      `${input.staffNote || 'Đã kiểm tra tình trạng da & lông trước Spa.'}${vetAlertSuffix}`,
      'SPA_PRECHECK',
    );

    const staffDto = this.mapAppointmentDto(updated, true, staffUser.role);
    this.gateway.broadcastAppointmentEvent('spa:precheck-submitted', this.mapAppointmentDto(updated, false));
    return staffDto;
  }

  async confirmPreCheck(
    customerUser: RequestUser,
    appointmentId: string,
  ): Promise<SpaAppointmentCardDto> {
    await this.getAppointmentDetail(customerUser, appointmentId);

    const preCheck = await this.prisma.spaPreCheck.findUnique({ where: { appointmentId } });
    if (!preCheck) {
      throw new BadRequestException('Chưa có biên bản kiểm tra trước tắm để xác nhận');
    }

    await this.prisma.spaPreCheck.update({
      where: { appointmentId },
      data: { customerConfirmedAt: new Date() },
    });

    const refreshed = await this.prisma.appointment.findUniqueOrThrow({
      where: { id: appointmentId },
      include: this.appointmentInclude,
    });

    const publicDto = this.mapAppointmentDto(refreshed, false);
    this.gateway.broadcastAppointmentEvent('spa:precheck-confirmed', publicDto);
    return this.mapAppointmentDto(refreshed, this.isStaff(customerUser.role));
  }

  // --------------------------------------------------------------------------
  // 2. CẬP NHẬT 5 BƯỚC DẤU CHÂN LIVE SPA REALTIME & ẢNH BEFORE / AFTER
  // --------------------------------------------------------------------------

  async advanceSpaStage(
    staffUser: RequestUser,
    appointmentId: string,
    input: AdvanceSpaStageInput,
  ): Promise<SpaAppointmentCardDto> {
    const existing = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        pet: {
          include: {
            coOwners: { where: { acceptedAt: { not: null }, userId: { not: null } } },
          },
        },
      },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy lịch hẹn Spa');
    }

    const prismaStage = input.stage as unknown as PrismaSpaStage;
    const nextStatus =
      input.stage === SpaStage.READY_SPARKLE
        ? PrismaAppointmentStatus.READY_FOR_PICKUP
        : PrismaAppointmentStatus.IN_PROGRESS;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.spaTrackingStep.upsert({
        where: {
          appointmentId_stage: {
            appointmentId,
            stage: prismaStage,
          },
        },
        update: {
          note: input.note ?? undefined,
          beforeImageUrl: input.beforeImageUrl ?? undefined,
          afterImageUrl: input.afterImageUrl ?? undefined,
          completedAt: new Date(),
        },
        create: {
          appointmentId,
          stage: prismaStage,
          note: input.note ?? null,
          beforeImageUrl: input.beforeImageUrl ?? null,
          afterImageUrl: input.afterImageUrl ?? null,
        },
      });

      return tx.appointment.update({
        where: { id: appointmentId },
        data: {
          currentSpaStage: prismaStage,
          status: nextStatus,
          assignedStaffUserId: existing.assignedStaffUserId ?? staffUser.userId,
        },
        include: this.appointmentInclude,
      });
    });

    const stageMeta = SPA_STAGE_TIMELINE.find((s) => s.stage === input.stage);
    await this.notifyPetFamily(
      existing.pet.ownerId,
      existing.pet.coOwners.map((c) => c.userId!),
      `${stageMeta?.emoji ?? '🐾'} ${existing.pet.name}: ${stageMeta?.titleVi ?? input.stage}`,
      input.note || stageMeta?.cuteSubtitleVi || 'Tiến trình Spa vừa được cập nhật!',
      'SPA_LIVE_STAGE',
    );

    this.gateway.broadcastAppointmentEvent(
      'spa:stage-updated',
      this.mapAppointmentDto(updated, false),
    );
    return this.mapAppointmentDto(updated, true, staffUser.role);
  }

  // --------------------------------------------------------------------------
  // 3. LƯU CÔNG THỨC CẮT RIÊNG CỦA BÉ & CẤP "PHIẾU BÉ NGOAN ĐI SPA"
  // --------------------------------------------------------------------------

  async savePetGroomingFormula(
    staffUser: RequestUser,
    petId: string,
    input: SaveGroomingFormulaInput,
  ) {
    const staff = await this.prisma.user.findUnique({ where: { id: staffUser.userId } });
    return this.prisma.petGroomingFormula.upsert({
      where: { petId },
      update: {
        preferredStyleId: input.preferredStyleId ?? undefined,
        backBladeMm: input.backBladeMm ?? undefined,
        bellyBladeMm: input.bellyBladeMm ?? undefined,
        legsScissorNote: input.legsScissorNote ?? undefined,
        faceTailNote: input.faceTailNote ?? undefined,
        preferredScent: input.preferredScent ?? undefined,
        updatedByStaffName: staff?.fullName ?? 'Master Groomer',
      },
      create: {
        petId,
        preferredStyleId: input.preferredStyleId ?? null,
        backBladeMm: input.backBladeMm ?? null,
        bellyBladeMm: input.bellyBladeMm ?? null,
        legsScissorNote: input.legsScissorNote ?? null,
        faceTailNote: input.faceTailNote ?? null,
        preferredScent: input.preferredScent ?? null,
        updatedByStaffName: staff?.fullName ?? 'Master Groomer',
      },
    });
  }

  async issueSpaReportCard(
    _staffUser: RequestUser,
    appointmentId: string,
    input: IssueSpaReportCardInput,
  ): Promise<SpaAppointmentCardDto> {
    const existing = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        customer: true,
        pet: {
          include: {
            coOwners: { where: { acceptedAt: { not: null }, userId: { not: null } } },
          },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy lịch hẹn Spa');
    }

    const earnedCoins = Math.max(
      5,
      Math.floor(existing.finalPriceVnd / 10_000) * BUSINESS_RULES.PAW_COINS_PER_10K_VND,
    );

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.spaReportCard.upsert({
        where: { appointmentId },
        update: {
          bathCooperationStars: input.bathCooperationStars,
          dryerBraveryStars: input.dryerBraveryStars,
          scentUsed: input.scentUsed,
          groomerSweetNote: input.groomerSweetNote,
          roseStampUnlocked: true,
        },
        create: {
          appointmentId,
          bathCooperationStars: input.bathCooperationStars,
          dryerBraveryStars: input.dryerBraveryStars,
          scentUsed: input.scentUsed,
          groomerSweetNote: input.groomerSweetNote,
          roseStampUnlocked: true,
        },
      });

      if (existing.status !== PrismaAppointmentStatus.COMPLETED) {
        const updatedCustomer = await tx.user.update({
          where: { id: existing.customerId },
          data: { pawCoins: { increment: earnedCoins } },
        });
        await tx.pawCoinTransaction.create({
          data: {
            userId: existing.customerId,
            type: PrismaCoinTxType.EARN_SPA,
            pointsDelta: earnedCoins,
            balanceAfter: updatedCustomer.pawCoins,
            referenceCode: existing.bookingCode,
            note: `Tích xu hoàn tất Spa cho bé ${existing.pet.name}`,
          },
        });
      }

      return tx.appointment.update({
        where: { id: appointmentId },
        data: {
          status: PrismaAppointmentStatus.COMPLETED,
          currentSpaStage: PrismaSpaStage.READY_SPARKLE,
          completedAt: new Date(),
        },
        include: this.appointmentInclude,
      });
    });

    await this.notifyPetFamily(
      existing.pet.ownerId,
      existing.pet.coOwners.map((c) => c.userId!),
      `🌸 Bé ${existing.pet.name} vừa nhận được Phiếu Bé Ngoan Đi Spa!`,
      `Hương thơm hôm nay: ${input.scentUsed}. "${input.groomerSweetNote}" (+${earnedCoins} Paw Coins)`,
      'SPA_REPORT_CARD',
    );

    this.gateway.broadcastAppointmentEvent(
      'spa:report-card-issued',
      this.mapAppointmentDto(updated, false),
    );
    return this.mapAppointmentDto(updated, true, _staffUser.role);
  }

  async rewardSocialShareReportCard(customerUser: RequestUser, appointmentId: string) {
    await this.getAppointmentDetail(customerUser, appointmentId);

    const card = await this.prisma.spaReportCard.findUnique({ where: { appointmentId } });
    if (!card) {
      throw new BadRequestException('Phiếu Bé Ngoan chưa được phát hành cho lịch hẹn này');
    }

    if (card.sharedAt) {
      return {
        bonusCoinsAwarded: 0,
        message: 'Bạn đã nhận thưởng chia sẻ cho Phiếu Bé Ngoan này rồi nhé!',
      };
    }

    const bonus = BUSINESS_RULES.SOCIAL_SHARE_BONUS_COINS;
    await this.prisma.$transaction(async (tx) => {
      await tx.spaReportCard.update({
        where: { appointmentId },
        data: { sharedAt: new Date() },
      });

      const updatedUser = await tx.user.update({
        where: { id: customerUser.userId },
        data: { pawCoins: { increment: bonus } },
      });

      await tx.pawCoinTransaction.create({
        data: {
          userId: customerUser.userId,
          type: PrismaCoinTxType.EARN_SOCIAL_SHARE,
          pointsDelta: bonus,
          balanceAfter: updatedUser.pawCoins,
          referenceCode: appointmentId,
          note: 'Thưởng chia sẻ ảnh Before/After & Phiếu Bé Ngoan Đi Spa',
        },
      });
    });

    return {
      bonusCoinsAwarded: bonus,
      message: `🎉 Tuyệt vời! Đã cộng +${bonus} Paw Coins vào ví của bạn!`,
    };
  }

  private async notifyPetFamily(
    ownerId: string,
    coOwnerUserIds: string[],
    title: string,
    body: string,
    category: string,
  ): Promise<void> {
    const recipients = Array.from(new Set([ownerId, ...coOwnerUserIds.filter(Boolean)]));
    if (recipients.length === 0) return;

    await this.prisma.notification.createMany({
      data: recipients.map((userId) => ({
        userId,
        title,
        body,
        category,
      })),
    });
  }

  private mapAppointmentDto(
    appt: {
      id: string;
      bookingCode: string;
      branchId: string;
      branch: { name: string };
      customerId: string;
      customer: { fullName: string; phone: string };
      petId: string;
      pet: {
        name: string;
        species: string;
        breed: string;
        weightKg: number;
        coatLength: string;
        groomingFormula: {
          backBladeMm: string | null;
          bellyBladeMm: string | null;
          legsScissorNote: string | null;
          faceTailNote: string | null;
          preferredScent: string | null;
          updatedByStaffName: string | null;
          preferredStyle: { name: string } | null;
        } | null;
        internalNotes: {
          id: string;
          warningTag: string;
          content: string;
          isPinned: boolean;
          createdAt: Date;
          author: { fullName: string };
        }[];
      };
      serviceId: string;
      service: { name: string; iconEmoji: string };
      assignedStaffUserId: string | null;
      assignedStaff: { fullName: string } | null;
      groomingStyle: { name: string } | null;
      scheduledAt: Date;
      estimatedEndAt: Date;
      estimatedDurationMin: number;
      status: string;
      currentSpaStage: string | null;
      originalPriceVnd: number;
      happyHourDiscountVnd: number;
      finalPriceVnd: number;
      customerNote: string | null;
      preCheck: {
        id: string;
        flags: string[];
        photoUrls: string[];
        staffNote: string | null;
        referToVet: boolean;
        customerConfirmedAt: Date | null;
        createdAt: Date;
      } | null;
      trackingSteps: {
        stage: string;
        note: string | null;
        beforeImageUrl: string | null;
        afterImageUrl: string | null;
        completedAt: Date;
      }[];
      spaReportCard: {
        id: string;
        bathCooperationStars: number;
        dryerBraveryStars: number;
        scentUsed: string;
        groomerSweetNote: string;
        roseStampUnlocked: boolean;
        sharedAt: Date | null;
        createdAt: Date;
      } | null;
    },
    includeInternalNotes: boolean,
    viewerRole: UserRole = UserRole.CUSTOMER,
  ): SpaAppointmentCardDto {
    const firstBefore =
      appt.trackingSteps.find((s) => s.beforeImageUrl)?.beforeImageUrl ??
      appt.preCheck?.photoUrls[0] ??
      null;
    const latestAfter =
      [...appt.trackingSteps].reverse().find((s) => s.afterImageUrl)?.afterImageUrl ?? null;

    return {
      id: appt.id,
      bookingCode: appt.bookingCode,
      branchId: appt.branchId,
      branchName: appt.branch.name,
      customerId: appt.customerId,
      customerName: appt.customer.fullName,
      customerPhone: maskCustomerPhoneForRole(appt.customer.phone, viewerRole),
      petId: appt.petId,
      petName: appt.pet.name,
      petSpecies: appt.pet.species as unknown as PetSpecies,
      petBreed: appt.pet.breed,
      petWeightKg: appt.pet.weightKg,
      petCoatLength: appt.pet.coatLength as unknown as CoatLength,
      serviceId: appt.serviceId,
      serviceName: appt.service.name,
      serviceEmoji: appt.service.iconEmoji,
      assignedStaffUserId: appt.assignedStaffUserId,
      assignedStaffName: appt.assignedStaff?.fullName ?? null,
      groomingStyleName: appt.groomingStyle?.name ?? null,
      scheduledAt: appt.scheduledAt.toISOString(),
      estimatedEndAt: appt.estimatedEndAt.toISOString(),
      estimatedDurationMin: appt.estimatedDurationMin,
      status: appt.status as unknown as AppointmentStatus,
      currentSpaStage: (appt.currentSpaStage as unknown as SpaStage | null) ?? null,
      originalPriceVnd: appt.originalPriceVnd,
      happyHourDiscountVnd: appt.happyHourDiscountVnd,
      finalPriceVnd: appt.finalPriceVnd,
      customerNote: appt.customerNote,
      beforeImageUrl: firstBefore,
      afterImageUrl: latestAfter,
      preCheck: appt.preCheck
        ? {
            id: appt.preCheck.id,
            flags: appt.preCheck.flags as unknown as PreCheckFlag[],
            photoUrls: appt.preCheck.photoUrls,
            staffNote: appt.preCheck.staffNote,
            referToVet: appt.preCheck.referToVet,
            customerConfirmedAt: appt.preCheck.customerConfirmedAt?.toISOString() ?? null,
            createdAt: appt.preCheck.createdAt.toISOString(),
          }
        : null,
      trackingSteps: appt.trackingSteps.map((st) => ({
        stage: st.stage as unknown as SpaStage,
        note: st.note,
        beforeImageUrl: st.beforeImageUrl,
        afterImageUrl: st.afterImageUrl,
        completedAt: st.completedAt.toISOString(),
      })),
      spaReportCard: appt.spaReportCard
        ? {
            id: appt.spaReportCard.id,
            bathCooperationStars: appt.spaReportCard.bathCooperationStars,
            dryerBraveryStars: appt.spaReportCard.dryerBraveryStars,
            scentUsed: appt.spaReportCard.scentUsed,
            groomerSweetNote: appt.spaReportCard.groomerSweetNote,
            roseStampUnlocked: appt.spaReportCard.roseStampUnlocked,
            sharedAt: appt.spaReportCard.sharedAt?.toISOString() ?? null,
            createdAt: appt.spaReportCard.createdAt.toISOString(),
          }
        : null,
      savedFormula: appt.pet.groomingFormula
        ? {
            preferredStyleName: appt.pet.groomingFormula.preferredStyle?.name ?? null,
            backBladeMm: appt.pet.groomingFormula.backBladeMm,
            bellyBladeMm: appt.pet.groomingFormula.bellyBladeMm,
            legsScissorNote: appt.pet.groomingFormula.legsScissorNote,
            faceTailNote: appt.pet.groomingFormula.faceTailNote,
            preferredScent: appt.pet.groomingFormula.preferredScent,
            updatedByStaffName: appt.pet.groomingFormula.updatedByStaffName,
          }
        : null,
      // QUY TẮC BẢO MẬT 4.1.5
      petInternalNotes: includeInternalNotes
        ? appt.pet.internalNotes.map((n) => ({
            id: n.id,
            warningTag: n.warningTag,
            content: n.content,
            isPinned: n.isPinned,
            authorName: n.author.fullName,
            createdAt: n.createdAt.toISOString(),
          }))
        : undefined,
    };
  }
}
