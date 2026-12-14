import { Injectable, NotFoundException } from '@nestjs/common';
import {
  BoardingSessionCardDto,
  PetSpecies,
  PostBoardingDiaryInput,
  UserRole,
} from '@pawfect/shared';
import {
  AppointmentStatus as PrismaApptStatus,
  OrderFulfillmentType as PrismaFulfillment,
  OrderStatus as PrismaOrderStatus,
  PaymentMethod as PrismaPayMethod,
  PaymentStatus as PrismaPayStatus,
} from '@prisma/client';
import { randomBytes } from 'crypto';
import { RequestUser } from '../../common/auth/auth.decorators';
import { LiveModulesAdapterService } from '../../common/live-center/live-modules-adapter.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { VetSosGateway } from './vet-sos.gateway';

@Injectable()
export class PetHotelService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: VetSosGateway,
    private readonly liveAdapter: LiveModulesAdapterService,
  ) {}

  async bookHotelStay(
    user: RequestUser,
    input: { branchId: string; petId: string; checkInIso: string; nights: number; note?: string },
  ) {
    let hotelService = await this.prisma.serviceCatalog.findFirst({
      where: { category: 'PET_HOTEL', isActive: true },
    });
    if (!hotelService) {
      hotelService = await this.prisma.serviceCatalog.create({
        data: {
          code: 'HOTEL-VIP-AUTO',
          name: 'Phòng Lưu Trú Pet Hotel VIP 24/7',
          category: 'PET_HOTEL',
          basePriceVnd: 250000,
          baseDurationMin: 1440,
          iconEmoji: '🏡',
        },
      });
    }

    const nights = Math.max(1, input.nights);
    const start = new Date(input.checkInIso);
    const end = new Date(start.getTime() + nights * 24 * 60 * 60_000);
    const totalVnd = hotelService.basePriceVnd * nights;
    const bookingCode = `HTL-${randomBytes(2).toString('hex').toUpperCase()}`;

    return this.prisma.appointment.create({
      data: {
        bookingCode,
        branchId: input.branchId,
        customerId: user.userId,
        petId: input.petId,
        serviceId: hotelService.id,
        scheduledAt: start,
        estimatedEndAt: end,
        estimatedDurationMin: nights * 1440,
        status: PrismaApptStatus.CHECKED_IN,
        originalPriceVnd: totalVnd,
        finalPriceVnd: totalVnd,
        customerNote: input.note ?? null,
      },
    });
  }

  async listBoardingSessions(
    user: RequestUser,
    branchId?: string,
  ): Promise<BoardingSessionCardDto[]> {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.listHotelSessions(user, branchId);
    }
    const isStaff = user.role !== UserRole.CUSTOMER;
    const appts = await this.prisma.appointment.findMany({
      where: {
        service: { category: 'PET_HOTEL' },
        status: { notIn: ['CANCELLED', 'NO_SHOW'] },
        ...(branchId ? { branchId } : {}),
        ...(isStaff
          ? {}
          : {
              OR: [
                { customerId: user.userId },
                { pet: { ownerId: user.userId } },
                {
                  pet: {
                    coOwners: { some: { userId: user.userId, acceptedAt: { not: null } } },
                  },
                },
              ],
            }),
      },
      include: {
        branch: { select: { name: true } },
        customer: { select: { fullName: true } },
        pet: true,
        boardingDiaries: { orderBy: { diaryDate: 'desc' } },
        bundledOrders: {
          where: { fulfillmentType: PrismaFulfillment.BOARDING_CAGE_TREAT },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { scheduledAt: 'desc' },
    });

    return appts.map((a, idx) => ({
      appointmentId: a.id,
      bookingCode: a.bookingCode,
      cageCode: `VIP-0${(idx % 9) + 1}`,
      branchName: a.branch.name,
      petId: a.pet.id,
      petName: a.pet.name,
      petSpecies: a.pet.species as unknown as PetSpecies,
      petBreed: a.pet.breed,
      ownerName: a.customer.fullName,
      checkInDate: a.scheduledAt.toISOString(),
      checkOutDate: a.estimatedEndAt.toISOString(),
      diaries: a.boardingDiaries.map((d) => ({
        id: d.id,
        diaryDate: d.diaryDate.toISOString(),
        mediaUrl: d.mediaUrl,
        appetiteStatus: d.appetiteStatus,
        pottyStatus: d.pottyStatus,
        moodStatus: d.moodStatus,
        staffCaption: d.staffCaption,
      })),
      remoteTreatsSent: a.bundledOrders.map((o) => ({
        treatName: o.note || 'Súp thưởng CIAO tại chuồng',
        priceVnd: o.totalVnd,
        sentAt: o.createdAt.toISOString(),
      })),
    }));
  }

  async postDailyDiary(
    _staffUser: RequestUser,
    appointmentId: string,
    input: PostBoardingDiaryInput,
  ) {
    const appt = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        pet: {
          include: {
            coOwners: { where: { acceptedAt: { not: null }, userId: { not: null } } },
          },
        },
      },
    });
    if (!appt) {
      throw new NotFoundException('Không tìm thấy phiếu lưu chuồng');
    }

    const diary = await this.prisma.boardingDiary.create({
      data: {
        appointmentId,
        mediaUrl: input.mediaUrl,
        appetiteStatus: input.appetiteStatus,
        pottyStatus: input.pottyStatus,
        moodStatus: input.moodStatus,
        staffCaption: input.staffCaption ?? null,
      },
    });

    const recipients = Array.from(
      new Set([appt.pet.ownerId, ...appt.pet.coOwners.map((c) => c.userId!).filter(Boolean)]),
    );
    await this.prisma.notification.createMany({
      data: recipients.map((userId) => ({
        userId,
        title: `🏡 Nhật ký lưu chuồng hôm nay của bé ${appt.pet.name}!`,
        body: `Ăn uống: ${input.appetiteStatus} • Tâm trạng: ${input.moodStatus}. Mở App xem clip mới của bé nhé!`,
        category: 'PET_HOTEL_DIARY',
      })),
    });

    this.gateway.emitBoardingUpdate(appt.petId, appt.branchId, 'hotel:diary-posted', diary);
    return diary;
  }

  /**
   * Chủ đi công tác ở xa bấm thưởng nóng 1 thanh súp CIAO / đồ chơi cho bé ngay tại chuồng!
   */
  async sendRemoteTreatToCage(
    customerUser: RequestUser,
    appointmentId: string,
    input: { treatName: string; priceVnd: number; lovingMessage?: string },
  ) {
    const appt = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { pet: true },
    });
    if (!appt) {
      throw new NotFoundException('Không tìm thấy phòng lưu chuồng của bé');
    }

    const orderCode = `TREAT-${randomBytes(2).toString('hex').toUpperCase()}`;
    const treatOrder = await this.prisma.order.create({
      data: {
        orderCode,
        branchId: appt.branchId,
        customerId: customerUser.userId,
        forPetId: appt.petId,
        linkedAppointmentId: appt.id,
        fulfillmentType: PrismaFulfillment.BOARDING_CAGE_TREAT,
        status: PrismaOrderStatus.CONFIRMED,
        paymentMethod: PrismaPayMethod.VIETQR,
        paymentStatus: PrismaPayStatus.PAID,
        subtotalVnd: input.priceVnd,
        totalVnd: input.priceVnd,
        note: `${input.treatName}${input.lovingMessage ? ` — "${input.lovingMessage}"` : ''}`,
      },
    });

    this.gateway.emitBoardingUpdate(appt.petId, appt.branchId, 'hotel:treat-ordered', {
      petName: appt.pet.name,
      treatName: input.treatName,
      lovingMessage: input.lovingMessage,
    });

    return {
      orderCode: treatOrder.orderCode,
      message: `🥫 Đã gửi yêu cầu thưởng "${input.treatName}" tới cô chăm sóc chuồng của bé ${appt.pet.name}!`,
    };
  }
}
