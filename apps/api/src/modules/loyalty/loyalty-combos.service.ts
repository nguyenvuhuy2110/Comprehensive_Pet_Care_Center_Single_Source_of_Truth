import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AvatarBadgeItemDto,
  BUSINESS_RULES,
  ComboPackageCardDto,
  CustomerComboPassCardDto,
  evaluateMembershipTierByCoins,
  UpsertComboPackageInput,
  UpsertHappyHourRuleInput,
  UpsertVoucherInput,
  UserRole,
} from '@pawfect/shared';
import {
  AppointmentStatus as PrismaApptStatus,
  MembershipTier as PrismaTier,
  PawCoinTxType as PrismaCoinTx,
  ServiceCategory as PrismaServiceCat,
  SpaStage as PrismaSpaStage,
} from '@prisma/client';
import { randomBytes } from 'crypto';
import { RequestUser } from '../../common/auth/auth.decorators';
import { LiveModulesAdapterService } from '../../common/live-center/live-modules-adapter.service';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class LoyaltyCombosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly liveAdapter: LiveModulesAdapterService,
  ) {}

  private isStaff(role: UserRole): boolean {
    return role !== UserRole.CUSTOMER;
  }

  // --------------------------------------------------------------------------
  // 1. SỔ TẮM ĐIỆN TỬ (COMBO STAMP PASSES & QR REDEEM AT RECEPTION)
  // --------------------------------------------------------------------------

  async listComboPackages(): Promise<ComboPackageCardDto[]> {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.listComboPackages();
    }
    const pkgs = await this.prisma.comboPackage.findMany({
      where: { isActive: true },
      include: { service: { select: { name: true } } },
      orderBy: { priceVnd: 'asc' },
    });

    return pkgs.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      serviceId: p.serviceId,
      serviceName: p.service.name,
      paidSessions: p.paidSessions,
      bonusSessions: p.bonusSessions,
      totalSessions: p.totalSessions,
      priceVnd: p.priceVnd,
      validityDays: p.validityDays,
      description: p.description,
    }));
  }

  async upsertComboPackage(actorUserId: string, input: UpsertComboPackageInput) {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.upsertComboPackage(input);
    }
    const totalSessions = input.paidSessions + input.bonusSessions;
    const saved = await this.prisma.comboPackage.upsert({
      where: { code: input.code },
      update: {
        name: input.name,
        serviceId: input.serviceId,
        paidSessions: input.paidSessions,
        bonusSessions: input.bonusSessions,
        totalSessions,
        priceVnd: input.priceVnd,
        validityDays: input.validityDays,
        description: input.description ?? null,
      },
      create: {
        code: input.code,
        name: input.name,
        serviceId: input.serviceId,
        paidSessions: input.paidSessions,
        bonusSessions: input.bonusSessions,
        totalSessions,
        priceVnd: input.priceVnd,
        validityDays: input.validityDays,
        description: input.description ?? null,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId,
        action: 'UPSERT_COMBO_PACKAGE',
        entityType: 'ComboPackage',
        entityId: saved.id,
        metadataJson: { code: saved.code, totalSessions, priceVnd: saved.priceVnd },
      },
    });

    return saved;
  }

  async purchaseComboPass(
    user: RequestUser,
    params: { comboPackageId: string; petId?: string | null },
  ): Promise<CustomerComboPassCardDto> {
    const pkg = await this.prisma.comboPackage.findUnique({
      where: { id: params.comboPackageId },
      include: { service: true },
    });
    if (!pkg || !pkg.isActive) {
      throw new NotFoundException('Không tìm thấy gói Sổ tắm Combo');
    }

    const passQrCode = `STAMP-${randomBytes(2).toString('hex').toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + pkg.validityDays);

    const earnedCoins = Math.floor(pkg.priceVnd / 10_000) * BUSINESS_RULES.PAW_COINS_PER_10K_VND;

    const passId = await this.prisma.$transaction(async (tx) => {
      const createdPass = await tx.customerComboPass.create({
        data: {
          passQrCode,
          comboPackageId: pkg.id,
          customerId: user.userId,
          petId: params.petId ?? null,
          totalSessions: pkg.totalSessions,
          usedSessions: 0,
          expiresAt,
        },
      });

      const currentUser = await tx.user.findUniqueOrThrow({ where: { id: user.userId } });
      const nextCoins = currentUser.pawCoins + earnedCoins;
      const promotedTier = evaluateMembershipTierByCoins(nextCoins).tier;

      await tx.user.update({
        where: { id: user.userId },
        data: {
          pawCoins: nextCoins,
          membershipTier: promotedTier as unknown as PrismaTier,
        },
      });

      await tx.pawCoinTransaction.create({
        data: {
          userId: user.userId,
          type: PrismaCoinTx.EARN_SPA,
          pointsDelta: earnedCoins,
          balanceAfter: nextCoins,
          referenceCode: passQrCode,
          note: `Tích xu mua Sổ tắm điện tử "${pkg.name}"`,
        },
      });

      // Mở khóa tự động khung Vương Miện Boss VIP khi sở hữu Sổ tắm Combo!
      if (params.petId) {
        const crownBadge = await tx.avatarBadgeCatalog.findUnique({
          where: { code: 'ROYAL_BOSS_CROWN' },
        });
        if (crownBadge) {
          await tx.petAchievementBadge.upsert({
            where: { petId_badgeId: { petId: params.petId, badgeId: crownBadge.id } },
            update: {},
            create: { petId: params.petId, badgeId: crownBadge.id },
          });
        }
      }

      return createdPass.id;
    });

    const passes = await this.listCustomerComboPasses(user);
    return passes.find((p) => p.id === passId) || passes[0];
  }

  /**
   * Danh sách Sổ tắm điện tử (Bao gồm cả sổ của các bé do gia đình đồng sở hữu "Ba Mẹ Cùng Chăm"!)
   */
  async listCustomerComboPasses(user: RequestUser): Promise<CustomerComboPassCardDto[]> {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.listComboPasses();
    }
    const staffMode = this.isStaff(user.role);
    const passes = await this.prisma.customerComboPass.findMany({
      where: staffMode
        ? {}
        : {
            OR: [
              { customerId: user.userId },
              {
                pet: {
                  OR: [
                    { ownerId: user.userId },
                    { coOwners: { some: { userId: user.userId, acceptedAt: { not: null } } } },
                  ],
                },
              },
            ],
          },
      include: {
        comboPackage: { include: { service: { select: { name: true } } } },
        customer: { select: { fullName: true } },
        pet: {
          include: {
            coOwners: {
              where: { acceptedAt: { not: null }, userId: { not: null } },
              include: { user: { select: { fullName: true } } },
            },
          },
        },
      },
      orderBy: { purchasedAt: 'desc' },
    });

    return passes.map((p) => ({
      id: p.id,
      passQrCode: p.passQrCode,
      comboName: p.comboPackage.name,
      serviceName: p.comboPackage.service.name,
      ownerName: p.customer.fullName,
      petId: p.petId,
      petName: p.pet?.name ?? null,
      totalSessions: p.totalSessions,
      usedSessions: p.usedSessions,
      remainingSessions: Math.max(0, p.totalSessions - p.usedSessions),
      expiresAt: p.expiresAt.toISOString(),
      purchasedAt: p.purchasedAt.toISOString(),
      familyCoOwnersAllowed:
        p.pet?.coOwners.map((c) => `${c.relationLabel} (${c.user?.fullName ?? ''})`) ?? [],
    }));
  }

  /**
   * Lễ tân quét mã QR Sổ tắm điện tử đóng con dấu chân "CỘP!" khi Check-in (Hỗ trợ cả mã từ người nhà đưa bé đi!)
   */
  async redeemComboStampQrAtCheckIn(
    staffUser: RequestUser,
    params: { passQrCode: string; appointmentId?: string | null; branchId?: string | null },
  ) {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.redeemComboStampQr(staffUser, {
        qrRedeemCode: params.passQrCode,
      });
    }
    const pass = await this.prisma.customerComboPass.findUnique({
      where: { passQrCode: params.passQrCode.trim().toUpperCase() },
      include: {
        comboPackage: { include: { service: true } },
        pet: {
          include: {
            coOwners: { where: { acceptedAt: { not: null }, userId: { not: null } } },
          },
        },
      },
    });

    if (!pass) {
      throw new NotFoundException('Không tìm thấy mã QR Sổ tắm điện tử này');
    }
    if (pass.expiresAt < new Date()) {
      throw new BadRequestException('Sổ tắm điện tử này đã hết thời hạn sử dụng');
    }
    if (pass.usedSessions >= pass.totalSessions) {
      throw new BadRequestException('Sổ tắm này đã sử dụng hết toàn bộ số buổi tắm');
    }

    let targetAppointmentId = params.appointmentId ?? null;
    if (!targetAppointmentId) {
      const targetBranch =
        (params.branchId
          ? await this.prisma.branch.findUnique({ where: { id: params.branchId } })
          : null) || (await this.prisma.branch.findFirst({ where: { isActive: true } }));

      const targetPet =
        pass.pet ||
        (await this.prisma.pet.findFirst({
          where: { ownerId: pass.customerId, isActive: true },
        }));

      if (!targetBranch || !targetPet) {
        throw new BadRequestException('Cần chọn lịch hẹn hoặc thú cưng để đóng dấu Sổ tắm');
      }

      const now = new Date();
      const end = new Date(now.getTime() + pass.comboPackage.service.baseDurationMin * 60_000);
      const walkInAppt = await this.prisma.appointment.create({
        data: {
          bookingCode: `CMB-${randomBytes(2).toString('hex').toUpperCase()}`,
          branchId: targetBranch.id,
          customerId: pass.customerId,
          petId: targetPet.id,
          serviceId: pass.comboPackage.serviceId,
          comboPassId: pass.id,
          scheduledAt: now,
          estimatedEndAt: end,
          estimatedDurationMin: pass.comboPackage.service.baseDurationMin,
          status: PrismaApptStatus.CHECKED_IN,
          currentSpaStage: PrismaSpaStage.CHECKED_IN,
          originalPriceVnd: pass.comboPackage.service.basePriceVnd,
          finalPriceVnd: 0, // Đã trả trước qua Sổ tắm Combo!
          checkedInAt: now,
        },
      });
      targetAppointmentId = walkInAppt.id;
    }

    const nextStampIndex = pass.usedSessions + 1;

    await this.prisma.$transaction([
      this.prisma.customerComboPass.update({
        where: { id: pass.id },
        data: { usedSessions: { increment: 1 } },
      }),
      this.prisma.comboUsageLog.create({
        data: {
          comboPassId: pass.id,
          appointmentId: targetAppointmentId,
          stampIndex: nextStampIndex,
          action: 'REDEEM_STAMP',
        },
      }),
      this.prisma.appointment.update({
        where: { id: targetAppointmentId },
        data: {
          comboPassId: pass.id,
          status: PrismaApptStatus.CHECKED_IN,
          currentSpaStage: PrismaSpaStage.CHECKED_IN,
          finalPriceVnd: 0,
          checkedInAt: new Date(),
        },
      }),
      this.prisma.auditLog.create({
        data: {
          actorUserId: staffUser.userId,
          action: 'REDEEM_COMBO_QR_STAMP',
          entityType: 'CustomerComboPass',
          entityId: pass.id,
          metadataJson: {
            passQrCode: pass.passQrCode,
            stampIndex: nextStampIndex,
            totalSessions: pass.totalSessions,
          },
        },
      }),
    ]);

    const familyIds = Array.from(
      new Set([
        pass.customerId,
        ...(pass.pet?.coOwners.map((c) => c.userId!).filter(Boolean) ?? []),
      ]),
    );
    await this.prisma.notification.createMany({
      data: familyIds.map((userId) => ({
        userId,
        title: `🐾 CỘP! Đã đóng dấu chân thứ ${nextStampIndex}/${pass.totalSessions}!`,
        body: `Sổ tắm "${pass.comboPackage.name}" vừa trừ 1 buổi tại quầy Lễ tân (Còn ${
          pass.totalSessions - nextStampIndex
        } buổi).`,
        category: 'COMBO_STAMP_SLAM',
      })),
    });

    return {
      passQrCode: pass.passQrCode,
      stampIndex: nextStampIndex,
      remainingSessions: pass.totalSessions - nextStampIndex,
      totalSessions: pass.totalSessions,
      message: `🐾 CỘP! Đã đóng con dấu chân buổi thứ ${nextStampIndex}/${pass.totalSessions} thành công!`,
    };
  }

  // --------------------------------------------------------------------------
  // 2. KHUNG GIỜ VÀNG HAPPY HOUR, VOUCHER & TỦ PHỤ KIỆN KHUNG AVATAR DŨNG SĨ
  // --------------------------------------------------------------------------

  async listHappyHourRules() {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.listHappyHours();
    }
    return this.prisma.happyHourRule.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async upsertHappyHourRule(actorUserId: string, input: UpsertHappyHourRuleInput) {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.upsertHappyHour(input);
    }
    const data = {
      branchId: input.branchId ?? null,
      name: input.name,
      daysOfWeek: input.daysOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      discountPercent: input.discountPercent,
      appliesToCategories: input.appliesToCategories as unknown as PrismaServiceCat[],
      isActive: input.isActive,
    };

    const rule = input.id
      ? await this.prisma.happyHourRule.update({ where: { id: input.id }, data })
      : await this.prisma.happyHourRule.create({ data });

    await this.prisma.auditLog.create({
      data: {
        actorUserId,
        action: 'UPSERT_HAPPY_HOUR_RULE',
        entityType: 'HappyHourRule',
        entityId: rule.id,
        metadataJson: { name: rule.name, discountPercent: rule.discountPercent },
      },
    });

    return rule;
  }

  async listVouchers() {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.listVouchers();
    }
    return this.prisma.voucher.findMany({
      where: { isActive: true, validUntil: { gte: new Date() } },
      orderBy: { coinCost: 'asc' },
    });
  }

  async upsertVoucher(_actorUserId: string, input: UpsertVoucherInput) {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.upsertVoucher(input);
    }
    const now = new Date();
    const until = new Date(now);
    until.setDate(until.getDate() + input.validDays);

    return this.prisma.voucher.upsert({
      where: { code: input.code.toUpperCase() },
      update: {
        title: input.title,
        discountPercent: input.discountPercent ?? null,
        discountAmountVnd: input.discountAmountVnd ?? null,
        minOrderVnd: input.minOrderVnd,
        coinCost: input.coinCost,
        validUntil: until,
      },
      create: {
        code: input.code.toUpperCase(),
        title: input.title,
        discountPercent: input.discountPercent ?? null,
        discountAmountVnd: input.discountAmountVnd ?? null,
        minOrderVnd: input.minOrderVnd,
        coinCost: input.coinCost,
        validFrom: now,
        validUntil: until,
      },
    });
  }

  async listAvatarBadgesForPet(petId?: string): Promise<AvatarBadgeItemDto[]> {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.listAvatarBadges();
    }
    const [catalog, pet] = await Promise.all([
      this.prisma.avatarBadgeCatalog.findMany({ orderBy: { coinCost: 'asc' } }),
      petId
        ? this.prisma.pet.findUnique({
            where: { id: petId },
            include: { achievements: true },
          })
        : Promise.resolve(null),
    ]);

    const unlockedSet = new Set(pet?.achievements.map((a) => a.badgeId) ?? []);
    return catalog.map((b) => ({
      id: b.id,
      code: b.code,
      name: b.name,
      description: b.description,
      iconEmoji: b.iconEmoji,
      coinCost: b.coinCost,
      unlockCondition: b.unlockCondition,
      isUnlocked: unlockedSet.has(b.id),
      isEquipped: pet?.equippedFrameCode === b.code,
    }));
  }

  async redeemPawCoinsReward(
    user: RequestUser,
    params: { rewardType: 'VOUCHER' | 'AVATAR_BADGE'; targetCode: string; petId?: string | null },
  ) {
    const account = await this.prisma.user.findUniqueOrThrow({ where: { id: user.userId } });

    if (params.rewardType === 'AVATAR_BADGE') {
      if (!params.petId) {
        throw new BadRequestException('Vui lòng chọn bé thú cưng để mở khóa phụ kiện khung Avatar');
      }
      const badge = await this.prisma.avatarBadgeCatalog.findUnique({
        where: { code: params.targetCode },
      });
      if (!badge) {
        throw new NotFoundException('Không tìm thấy phụ kiện khung Avatar này');
      }
      if (account.pawCoins < badge.coinCost) {
        throw new BadRequestException(
          `Ví của bạn hiện có ${account.pawCoins} Paw Coins, cần ${badge.coinCost} xu để đổi "${badge.name}"`,
        );
      }

      const nextBalance = account.pawCoins - badge.coinCost;
      await this.prisma.$transaction([
        this.prisma.user.update({
          where: { id: user.userId },
          data: { pawCoins: nextBalance },
        }),
        this.prisma.pawCoinTransaction.create({
          data: {
            userId: user.userId,
            type: PrismaCoinTx.REDEEM_AVATAR_ITEM,
            pointsDelta: -badge.coinCost,
            balanceAfter: nextBalance,
            referenceCode: badge.code,
            note: `Đổi phụ kiện khung Avatar "${badge.name}"`,
          },
        }),
        this.prisma.petAchievementBadge.upsert({
          where: { petId_badgeId: { petId: params.petId, badgeId: badge.id } },
          update: {},
          create: { petId: params.petId, badgeId: badge.id },
        }),
        this.prisma.pet.update({
          where: { id: params.petId },
          data: { equippedFrameCode: badge.code },
        }),
      ]);

      return {
        remainingPawCoins: nextBalance,
        message: `${badge.iconEmoji} Đã mở khóa & đeo khung "${badge.name}" lên Thẻ Căn Cước Pet ID của bé!`,
      };
    }

    const voucher = await this.prisma.voucher.findUnique({
      where: { code: params.targetCode.toUpperCase() },
    });
    if (!voucher || !voucher.isActive) {
      throw new NotFoundException('Không tìm thấy Voucher ưu đãi này');
    }
    if (account.pawCoins < voucher.coinCost) {
      throw new BadRequestException(`Cần ${voucher.coinCost} Paw Coins để đổi Voucher này`);
    }

    const nextBalance = account.pawCoins - voucher.coinCost;
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.userId },
        data: { pawCoins: nextBalance },
      }),
      this.prisma.pawCoinTransaction.create({
        data: {
          userId: user.userId,
          type: PrismaCoinTx.REDEEM_VOUCHER,
          pointsDelta: -voucher.coinCost,
          balanceAfter: nextBalance,
          referenceCode: voucher.code,
          note: `Đổi mã ưu đãi "${voucher.title}"`,
        },
      }),
    ]);

    return {
      remainingPawCoins: nextBalance,
      voucherCode: voucher.code,
      message: `🎟️ Đổi thành công mã "${voucher.code}" — ${voucher.title}!`,
    };
  }

  async equipPetAvatarBadge(user: RequestUser, petId: string, badgeCode: string) {
    const pet = await this.prisma.pet.findUnique({
      where: { id: petId },
      include: {
        coOwners: { where: { acceptedAt: { not: null }, userId: { not: null } } },
        achievements: { include: { badge: true } },
      },
    });
    if (!pet) {
      throw new NotFoundException('Không tìm thấy hồ sơ bé');
    }

    if (
      !this.isStaff(user.role) &&
      pet.ownerId !== user.userId &&
      !pet.coOwners.some((c) => c.userId === user.userId)
    ) {
      throw new ForbiddenException('Bạn không có quyền chỉnh khung Avatar của bé này');
    }

    const isUnlocked = pet.achievements.some((a) => a.badge.code === badgeCode);
    if (!isUnlocked) {
      throw new BadRequestException('Phụ kiện khung Avatar này chưa được mở khóa cho bé');
    }

    await this.prisma.pet.update({
      where: { id: petId },
      data: { equippedFrameCode: badgeCode },
    });

    return { equippedFrameCode: badgeCode };
  }
}
