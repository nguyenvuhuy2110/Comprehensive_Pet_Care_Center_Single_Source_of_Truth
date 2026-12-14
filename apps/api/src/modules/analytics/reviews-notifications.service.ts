import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  CreateServiceReviewInput,
  NotificationCenterResponseDto,
  NotificationItemDto,
  PawCoinTxType,
  PetSpecies,
  ReviewableAppointmentDto,
  ServiceCategory,
  ServiceReviewDto,
  UserRole,
  evaluateMembershipTierByCoins,
  resolveNotificationCategoryMeta,
} from '@pawfect/shared';
import { RequestUser } from '../../common/auth/auth.decorators';
import { LiveModulesAdapterService } from '../../common/live-center/live-modules-adapter.service';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class ReviewsNotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly liveAdapter?: LiveModulesAdapterService,
  ) {}

  private mapReviewDto(review: {
    id: string;
    appointmentId: string;
    customerId: string;
    staffProfileId: string | null;
    rating: number;
    comment: string | null;
    photoUrls: string[];
    createdAt: Date;
    customer: { fullName: string };
    staffProfile: {
      title: string;
      user: { fullName: string; role: string };
    } | null;
    appointment: {
      branchId: string;
      branch: { name: string };
      service: { name: string; category: string };
      pet: { id: string; name: string; species: string };
      assignedStaff: { fullName: string; role: string } | null;
    };
  }): ServiceReviewDto {
    const staffName =
      review.staffProfile?.user.fullName ||
      review.appointment.assignedStaff?.fullName ||
      'Đội ngũ Pawfect Care';
    const staffRole = (review.staffProfile?.user.role ||
      review.appointment.assignedStaff?.role ||
      UserRole.GROOMER) as UserRole;
    const staffTitle =
      review.staffProfile?.title ||
      (staffRole === UserRole.VET ? 'Bác sĩ Thú y' : 'Chuyên viên Grooming');

    return {
      id: review.id,
      appointmentId: review.appointmentId,
      serviceName: review.appointment.service.name,
      serviceCategory: review.appointment.service.category as ServiceCategory,
      petId: review.appointment.pet.id,
      petName: review.appointment.pet.name,
      petSpecies: review.appointment.pet.species as PetSpecies,
      customerId: review.customerId,
      customerName: review.customer.fullName,
      staffProfileId: review.staffProfileId,
      staffName,
      staffRole,
      staffTitle,
      branchId: review.appointment.branchId,
      branchName: review.appointment.branch.name,
      rating: review.rating,
      comment: review.comment,
      photoUrls: review.photoUrls,
      createdAt: review.createdAt.toISOString(),
    };
  }

  async listReviews(filters?: {
    branchId?: string;
    staffProfileId?: string;
    limit?: number;
  }): Promise<ServiceReviewDto[]> {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      return this.liveAdapter.listReviews({ branchId: filters?.branchId });
    }
    const take = Math.min(Math.max(filters?.limit || 30, 1), 100);
    const reviews = await this.prisma.review.findMany({
      where: {
        ...(filters?.staffProfileId ? { staffProfileId: filters.staffProfileId } : {}),
        ...(filters?.branchId
          ? {
              appointment: {
                branchId: filters.branchId,
              },
            }
          : {}),
      },
      include: {
        customer: { select: { fullName: true } },
        staffProfile: {
          include: {
            user: { select: { fullName: true, role: true } },
          },
        },
        appointment: {
          include: {
            branch: { select: { name: true } },
            service: { select: { name: true, category: true } },
            pet: { select: { id: true, name: true, species: true } },
            assignedStaff: { select: { fullName: true, role: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take,
    });

    return reviews.map((r) => this.mapReviewDto(r));
  }

  async listCustomerReviewableAppointments(
    user: RequestUser,
  ): Promise<ReviewableAppointmentDto[]> {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      return this.liveAdapter.listReviewableAppointments(user);
    }
    const appointments = await this.prisma.appointment.findMany({
      where: {
        status: 'COMPLETED',
        OR: [
          { customerId: user.userId },
          { pet: { ownerId: user.userId } },
          { pet: { coOwners: { some: { userId: user.userId } } } },
        ],
      },
      include: {
        branch: { select: { name: true } },
        service: { select: { name: true, category: true } },
        pet: { select: { id: true, name: true, species: true } },
        assignedStaff: {
          include: {
            staffProfile: true,
          },
        },
        review: {
          include: {
            customer: { select: { fullName: true } },
            staffProfile: {
              include: {
                user: { select: { fullName: true, role: true } },
              },
            },
            appointment: {
              include: {
                branch: { select: { name: true } },
                service: { select: { name: true, category: true } },
                pet: { select: { id: true, name: true, species: true } },
                assignedStaff: { select: { fullName: true, role: true } },
              },
            },
          },
        },
      },
      orderBy: { scheduledAt: 'desc' },
      take: 25,
    });

    return appointments.map((appt) => {
      const staffRole = (appt.assignedStaff?.role || UserRole.GROOMER) as UserRole;
      return {
        appointmentId: appt.id,
        scheduledAt: appt.scheduledAt.toISOString(),
        completedAt: appt.completedAt ? appt.completedAt.toISOString() : null,
        serviceName: appt.service.name,
        serviceCategory: appt.service.category as ServiceCategory,
        branchName: appt.branch.name,
        petId: appt.pet.id,
        petName: appt.pet.name,
        petSpecies: appt.pet.species as PetSpecies,
        staffProfileId: appt.assignedStaff?.staffProfile?.id || null,
        staffName: appt.assignedStaff?.fullName || 'Chuyên viên Pawfect Care',
        staffRole,
        staffTitle:
          appt.assignedStaff?.staffProfile?.title ||
          (staffRole === UserRole.VET ? 'Bác sĩ Thú y' : 'Chuyên viên Grooming'),
        existingReview: appt.review ? this.mapReviewDto(appt.review) : null,
      };
    });
  }

  /**
   * Rule 4.1.4:
   * - Only COMPLETED appointments can be reviewed.
   * - Strictly 1 review per appointmentId (prevents spam / rating inflation).
   * - Atomically updates StaffProfile.ratingAvg & StaffProfile.ratingCount and awards +5 Paw Coins.
   */
  async createServiceReview(
    user: RequestUser,
    input: CreateServiceReviewInput,
  ): Promise<{ review: ServiceReviewDto; bonusCoinsEarned: number; newPawCoinsBalance: number }> {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      const review = this.liveAdapter.createServiceReview(user, input);
      return { review, bonusCoinsEarned: 5, newPawCoinsBalance: 375 };
    }
    const appt = await this.prisma.appointment.findUnique({
      where: { id: input.appointmentId },
      include: {
        pet: {
          include: {
            coOwners: true,
          },
        },
        service: true,
        branch: true,
        assignedStaff: {
          include: {
            staffProfile: true,
          },
        },
        review: true,
      },
    });

    if (!appt) {
      throw new NotFoundException('Không tìm thấy lịch hẹn dịch vụ này.');
    }

    const isFamilyAuthorized =
      appt.customerId === user.userId ||
      appt.pet.ownerId === user.userId ||
      appt.pet.coOwners.some((co) => co.userId === user.userId);

    if (!isFamilyAuthorized && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Bạn không có quyền đánh giá lịch hẹn của gia đình khác.');
    }

    if (appt.status !== 'COMPLETED') {
      throw new BadRequestException(
        'Chỉ có thể đánh giá sao sau khi buổi Spa / Khám bệnh đã hoàn tất (COMPLETED).',
      );
    }

    if (appt.review) {
      throw new ConflictException(
        'Mỗi lịch hẹn hoàn tất chỉ được gửi đánh giá 1 lần duy nhất để đảm bảo minh bạch.',
      );
    }

    const staffProfileId = appt.assignedStaff?.staffProfile?.id || null;
    const tagPrefix =
      input.quickTags && input.quickTags.length > 0 ? `[${input.quickTags.join(' • ')}] ` : '';
    const mergedComment = `${tagPrefix}${input.comment?.trim() || ''}`.trim() || null;
    const bonusCoins = 5;

    const result = await this.prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          appointmentId: appt.id,
          customerId: user.userId,
          staffProfileId,
          rating: input.rating,
          comment: mergedComment,
          photoUrls: input.photoUrls || [],
        },
        include: {
          customer: { select: { fullName: true } },
          staffProfile: {
            include: {
              user: { select: { fullName: true, role: true } },
            },
          },
          appointment: {
            include: {
              branch: { select: { name: true } },
              service: { select: { name: true, category: true } },
              pet: { select: { id: true, name: true, species: true } },
              assignedStaff: { select: { fullName: true, role: true } },
            },
          },
        },
      });

      if (staffProfileId) {
        const agg = await tx.review.aggregate({
          where: { staffProfileId },
          _avg: { rating: true },
          _count: { rating: true },
        });
        await tx.staffProfile.update({
          where: { id: staffProfileId },
          data: {
            ratingAvg: Number((agg._avg.rating || input.rating).toFixed(2)),
            ratingCount: agg._count.rating || 1,
          },
        });
      }

      const customer = await tx.user.findUniqueOrThrow({
        where: { id: user.userId },
      });
      const updatedBalance = customer.pawCoins + bonusCoins;
      const nextTier = evaluateMembershipTierByCoins(updatedBalance).tier;

      await tx.user.update({
        where: { id: user.userId },
        data: {
          pawCoins: updatedBalance,
          membershipTier: nextTier,
        },
      });

      await tx.pawCoinTransaction.create({
        data: {
          userId: user.userId,
          type: appt.service.category.startsWith('VET')
            ? PawCoinTxType.EARN_VET
            : PawCoinTxType.EARN_SPA,
          pointsDelta: bonusCoins,
          balanceAfter: updatedBalance,
          referenceCode: `REVIEW_${created.id.slice(-6).toUpperCase()}`,
          note: `Thưởng +${bonusCoins} xu cảm ơn đánh giá ${input.rating}⭐ cho bé ${appt.pet.name}`,
        },
      });

      await tx.notification.create({
        data: {
          userId: user.userId,
          title: `Cảm ơn đánh giá ${input.rating}⭐ cho bé ${appt.pet.name}!`,
          body: `Ví Paw Coins vừa được cộng +${bonusCoins} xu xương thưởng từ phản hồi dịch vụ ${appt.service.name}.`,
          category: 'BIRTHDAY_PROMO',
          deepLink: '/(tabs)/loyalty',
        },
      });

      return { created, updatedBalance };
    });

    return {
      review: this.mapReviewDto(result.created),
      bonusCoinsEarned: bonusCoins,
      newPawCoinsBalance: result.updatedBalance,
    };
  }

  // ============================================================================
  // UNIFIED NOTIFICATION CENTER
  // ============================================================================

  async getNotificationCenter(user: RequestUser): Promise<NotificationCenterResponseDto> {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      return this.liveAdapter.getNotificationCenter(user);
    }
    const [storedNotifications, upcomingCareReminders, lowPantryTrackers, activeBirthdayBoxes] =
      await Promise.all([
        this.prisma.notification.findMany({
          where: { userId: user.userId },
          orderBy: { createdAt: 'desc' },
          take: 50,
        }),
        this.prisma.careReminder.findMany({
          where: {
            isCompleted: false,
            dueAt: { lte: new Date(Date.now() + 14 * 86_400_000) },
            pet: {
              OR: [
                { ownerId: user.userId },
                { coOwners: { some: { userId: user.userId } } },
              ],
            },
          },
          include: { pet: { select: { name: true } } },
          orderBy: { dueAt: 'asc' },
          take: 5,
        }),
        this.prisma.smartPantryTracker.findMany({
          where: {
            isDepleted: false,
            estimatedRunOutDate: { lte: new Date(Date.now() + 6 * 86_400_000) },
            pet: {
              OR: [
                { ownerId: user.userId },
                { coOwners: { some: { userId: user.userId } } },
              ],
            },
          },
          include: {
            pet: { select: { name: true } },
            product: { select: { name: true } },
          },
          take: 4,
        }),
        this.prisma.birthdayBoxOffer.findMany({
          where: {
            isClaimed: false,
            expiresAt: { gte: new Date() },
            pet: {
              OR: [
                { ownerId: user.userId },
                { coOwners: { some: { userId: user.userId } } },
              ],
            },
          },
          include: { pet: { select: { name: true } } },
          take: 3,
        }),
      ]);

    const items: NotificationItemDto[] = storedNotifications.map((n) => {
      const meta = resolveNotificationCategoryMeta(n.category);
      return {
        id: n.id,
        title: n.title,
        body: n.body,
        category: meta.category,
        rawCategory: n.category,
        labelVi: meta.labelVi,
        iconEmoji: meta.iconEmoji,
        pastelBgHex: meta.pastelBgHex,
        badgeTextHex: meta.badgeTextHex,
        deepLink: n.deepLink,
        isRead: n.isRead,
        createdAt: n.createdAt.toISOString(),
      };
    });

    // Enrich with live upcoming reminders if not already duplicated by title
    const existingTitles = new Set(items.map((i) => i.title));

    for (const cr of upcomingCareReminders) {
      const title = `Lịch nhắc sức khỏe bé ${cr.pet.name}: ${cr.title}`;
      if (!existingTitles.has(title)) {
        const meta = resolveNotificationCategoryMeta('VACCINE_REMINDER');
        items.push({
          id: `live-care-${cr.id}`,
          title,
          body:
            cr.description ||
            `Đến hạn ngày ${cr.dueAt.toISOString().slice(0, 10)}. Chạm để đặt lịch Bác sĩ ngay!`,
          category: meta.category,
          rawCategory: cr.type,
          labelVi: meta.labelVi,
          iconEmoji: meta.iconEmoji,
          pastelBgHex: meta.pastelBgHex,
          badgeTextHex: meta.badgeTextHex,
          deepLink: '/(tabs)/vet-care',
          isRead: false,
          createdAt: cr.createdAt.toISOString(),
        });
      }
    }

    for (const sp of lowPantryTrackers) {
      const daysLeft = Math.max(
        0,
        Math.ceil((sp.estimatedRunOutDate.getTime() - Date.now()) / 86_400_000),
      );
      const title = `Bát hạt của bé ${sp.pet.name} chỉ còn khoảng ${daysLeft} ngày!`;
      if (!existingTitles.has(title)) {
        const meta = resolveNotificationCategoryMeta('SMART_PANTRY');
        items.push({
          id: `live-pantry-${sp.id}`,
          title,
          body: `${sp.product.name} dự kiến hết vào ${sp.estimatedRunOutDate.toISOString().slice(0, 10)}. Đặt lại 1 chạm để không bị đứt bữa nhé!`,
          category: meta.category,
          rawCategory: 'SMART_PANTRY',
          labelVi: meta.labelVi,
          iconEmoji: meta.iconEmoji,
          pastelBgHex: meta.pastelBgHex,
          badgeTextHex: meta.badgeTextHex,
          deepLink: '/(tabs)/shop',
          isRead: false,
          createdAt: sp.purchasedAt.toISOString(),
        });
      }
    }

    for (const bb of activeBirthdayBoxes) {
      const title = `🎂 Hộp quà sinh nhật ${bb.boxTitle} đang chờ mở nắp!`;
      if (!existingTitles.has(title)) {
        const meta = resolveNotificationCategoryMeta('BIRTHDAY_PROMO');
        items.push({
          id: `live-bday-${bb.id}`,
          title,
          body: `${bb.giftItemsSummary} — ưu đãi đặc biệt mừng tuổi mới cho bé ${bb.pet.name}.`,
          category: meta.category,
          rawCategory: 'BIRTHDAY_PROMO',
          labelVi: meta.labelVi,
          iconEmoji: meta.iconEmoji,
          pastelBgHex: meta.pastelBgHex,
          badgeTextHex: meta.badgeTextHex,
          deepLink: '/(tabs)/loyalty',
          isRead: false,
          createdAt: bb.createdAt.toISOString(),
        });
      }
    }

    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const unreadCount = items.filter((i) => !i.isRead).length;

    return {
      unreadCount,
      totalCount: items.length,
      items,
    };
  }

  async markNotificationRead(
    user: RequestUser,
    notificationId: string,
  ): Promise<{ id: string; isRead: boolean }> {
    if (notificationId.startsWith('live-')) {
      return { id: notificationId, isRead: true };
    }
    const notif = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId: user.userId },
    });
    if (!notif) {
      throw new NotFoundException('Không tìm thấy thông báo.');
    }
    await this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
    return { id: notificationId, isRead: true };
  }

  async markAllNotificationsRead(user: RequestUser): Promise<{ updatedCount: number }> {
    const res = await this.prisma.notification.updateMany({
      where: { userId: user.userId, isRead: false },
      data: { isRead: true },
    });
    return { updatedCount: res.count };
  }
}
