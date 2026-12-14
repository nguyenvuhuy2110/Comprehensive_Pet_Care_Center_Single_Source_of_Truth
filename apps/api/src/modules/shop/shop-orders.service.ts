import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  buildVietQrTransferPayload,
  BUSINESS_RULES,
  calculateOrderPricingPreview,
  calculateSmartPantryForecast,
  CreateShopOrderInput,
  OrderCardDto,
  OrderFulfillmentType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PetSafetyMatchStatus,
  SmartPantryBowlDto,
  UserRole,
} from '@pawfect/shared';
import {
  OrderFulfillmentType as PrismaFulfillment,
  OrderStatus as PrismaOrderStatus,
  PawCoinTxType as PrismaCoinTx,
  PaymentMethod as PrismaPayMethod,
  PaymentStatus as PrismaPayStatus,
} from '@prisma/client';
import { randomBytes } from 'crypto';
import { RequestUser } from '../../common/auth/auth.decorators';
import { LiveModulesAdapterService } from '../../common/live-center/live-modules-adapter.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ShopInventoryService } from './shop-inventory.service';

@Injectable()
export class ShopOrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly inventoryService: ShopInventoryService,
    @Optional() private readonly liveAdapter?: LiveModulesAdapterService,
  ) {}

  private isStaff(role: UserRole): boolean {
    return role !== UserRole.CUSTOMER;
  }

  /**
   * Gợi ý thông minh "Tiện tay gom đơn nhận tại quầy khi đón bé đi Spa (-5% + 0đ ship)"
   */
  async getSpaPickupSuggestions(appointmentId: string) {
    const appt = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { pet: true, branch: true },
    });
    if (!appt) {
      throw new NotFoundException('Không tìm thấy lịch hẹn Spa');
    }

    const personalizedShelf = await this.inventoryService.listProducts({
      branchId: appt.branchId,
      petId: appt.petId,
    });

    const safePicks = personalizedShelf
      .filter(
        (p) =>
          p.stockQuantity > 0 &&
          (p.safetyEvaluation?.status === PetSafetyMatchStatus.VET_RECOMMENDED ||
            p.safetyEvaluation?.status === PetSafetyMatchStatus.SAFE_MATCH),
      )
      .slice(0, 4)
      .map((p) => ({
        ...p,
        spaBundlePriceVnd:
          Math.round(
            (p.effectivePriceVnd * (100 - BUSINESS_RULES.PICKUP_CROSS_SELL_DISCOUNT_PERCENT)) /
              100 /
              1000,
          ) * 1000,
      }));

    return {
      appointmentId: appt.id,
      bookingCode: appt.bookingCode,
      petName: appt.pet.name,
      branchName: appt.branch.name,
      estimatedPickupAt: appt.estimatedEndAt.toISOString(),
      discountPercent: BUSINESS_RULES.PICKUP_CROSS_SELL_DISCOUNT_PERCENT,
      recommendedItems: safePicks,
    };
  }

  /**
   * Tạo đơn hàng Online / Gom đón bé Spa / Bán POS tại quầy (Atomic Inventory Transaction - Rule 4.1.3)
   */
  async createOrder(user: RequestUser, input: CreateShopOrderInput): Promise<OrderCardDto> {
    const datePrefix = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const orderCode = `SHP-${datePrefix}-${randomBytes(2).toString('hex').toUpperCase()}`;

    const petShelf = input.forPetId
      ? await this.inventoryService.listProducts({
          branchId: input.branchId,
          petId: input.forPetId,
        })
      : [];

    const createdId = await this.prisma.$transaction(async (tx) => {
      let subtotalVnd = 0;
      const preparedItems: {
        productId: string;
        quantity: number;
        unitPriceVnd: number;
        safetyFlagSnapshot: string | null;
      }[] = [];

      for (const reqItem of input.items) {
        const product = await tx.product.findUnique({
          where: { id: reqItem.productId },
        });
        if (!product || !product.isActive) {
          throw new NotFoundException(`Sản phẩm ${reqItem.productId} không tồn tại`);
        }

        const inv = await tx.branchInventory.findUnique({
          where: {
            branchId_productId: {
              branchId: input.branchId,
              productId: product.id,
            },
          },
        });

        if (!inv || inv.quantity < reqItem.quantity) {
          throw new BadRequestException(
            `Sản phẩm "${product.name}" tại chi nhánh hiện chỉ còn ${inv?.quantity ?? 0} sản phẩm trong kho`,
          );
        }

        // Trừ kho nguyên tử chống bán âm
        await tx.branchInventory.update({
          where: { id: inv.id },
          data: { quantity: { decrement: reqItem.quantity } },
        });

        const unitPriceVnd = product.salePriceVnd ?? product.priceVnd;
        subtotalVnd += unitPriceVnd * reqItem.quantity;

        const evaluated = petShelf.find((p) => p.id === product.id)?.safetyEvaluation;
        preparedItems.push({
          productId: product.id,
          quantity: reqItem.quantity,
          unitPriceVnd,
          safetyFlagSnapshot: evaluated?.status ?? null,
        });
      }

      const pricing = calculateOrderPricingPreview({
        subtotalVnd,
        fulfillmentType: input.fulfillmentType,
      });

      const qrInfo =
        input.paymentMethod === PaymentMethod.VIETQR
          ? buildVietQrTransferPayload({
              bankId: this.config.get<string>('VIETQR_BANK_ID', 'MB'),
              accountNo: this.config.get<string>('VIETQR_ACCOUNT_NO', '0000123456789'),
              accountName: this.config.get<string>(
                'VIETQR_ACCOUNT_NAME',
                'TRUNG TAM THU CUNG PAWFECT CARE',
              ),
              amountVnd: pricing.totalVnd,
              orderCode,
            })
          : null;

      const isImmediatePos =
        input.fulfillmentType === OrderFulfillmentType.IN_STORE_POS &&
        input.paymentMethod === PaymentMethod.CASH_POS;

      const order = await tx.order.create({
        data: {
          orderCode,
          branchId: input.branchId,
          customerId: user.userId,
          forPetId: input.forPetId ?? null,
          linkedAppointmentId: input.linkedAppointmentId ?? null,
          fulfillmentType: input.fulfillmentType as unknown as PrismaFulfillment,
          status: isImmediatePos ? PrismaOrderStatus.COMPLETED : PrismaOrderStatus.CONFIRMED,
          paymentMethod: input.paymentMethod as unknown as PrismaPayMethod,
          paymentStatus: isImmediatePos ? PrismaPayStatus.PAID : PrismaPayStatus.UNPAID,
          subtotalVnd,
          discountVnd: pricing.discountVnd,
          shippingFeeVnd: pricing.shippingFeeVnd,
          totalVnd: pricing.totalVnd,
          shippingAddress: input.shippingAddress ?? null,
          vietQrPayload: qrInfo ? JSON.stringify(qrInfo) : null,
          note: input.note ?? null,
          items: {
            create: preparedItems,
          },
          paymentTransactions: {
            create: {
              amountVnd: pricing.totalVnd,
              method: input.paymentMethod as unknown as PrismaPayMethod,
              status: isImmediatePos ? PrismaPayStatus.PAID : PrismaPayStatus.UNPAID,
              providerRef: qrInfo?.transferContent ?? orderCode,
              paidAt: isImmediatePos ? new Date() : null,
            },
          },
        },
      });

      return order.id;
    });

    const detail = await this.getOrderById(user, createdId);
    if (detail.status === OrderStatus.COMPLETED) {
      await this.activateSmartPantryAndLoyalty(createdId);
    }
    return detail;
  }

  async listOrders(
    user: RequestUser,
    filters: { branchId?: string; status?: string; spaPickupOnly?: boolean },
  ): Promise<OrderCardDto[]> {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      return this.liveAdapter.listShopOrders(user, filters.branchId);
    }
    const staffMode = this.isStaff(user.role);
    const scopedBranchId =
      staffMode && user.role !== UserRole.ADMIN && user.branchId
        ? user.branchId
        : filters.branchId;

    const orders = await this.prisma.order.findMany({
      where: {
        ...(staffMode ? {} : { customerId: user.userId }),
        ...(scopedBranchId ? { branchId: scopedBranchId } : {}),
        ...(filters.status ? { status: filters.status as PrismaOrderStatus } : {}),
        ...(filters.spaPickupOnly
          ? { fulfillmentType: PrismaFulfillment.SPA_PICKUP_BUNDLE }
          : {}),
      },
      include: {
        branch: { select: { name: true } },
        customer: { select: { fullName: true, phone: true } },
        forPet: { select: { name: true } },
        linkedAppointment: { select: { bookingCode: true, estimatedEndAt: true } },
        items: { include: { product: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return orders.map((o) => this.mapOrderDto(o));
  }

  async getOrderById(user: RequestUser, orderId: string): Promise<OrderCardDto> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        branch: { select: { name: true } },
        customer: { select: { fullName: true, phone: true } },
        forPet: { select: { name: true } },
        linkedAppointment: { select: { bookingCode: true, estimatedEndAt: true } },
        items: { include: { product: { select: { name: true } } } },
      },
    });

    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    if (!this.isStaff(user.role) && order.customerId !== user.userId) {
      throw new ForbiddenException('Bạn không có quyền xem đơn hàng của khách khác');
    }

    return this.mapOrderDto(order);
  }

  /**
   * Lễ tân xác nhận thanh toán VietQR / đóng gói túi sẵn ở quầy đón bé / hoàn tất giao hàng
   */
  async updateOrderFulfillment(
    staffUser: RequestUser,
    orderId: string,
    params: { status: OrderStatus; markPaid?: boolean },
  ): Promise<OrderCardDto> {
    const existing = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: params.status as unknown as PrismaOrderStatus,
        ...(params.markPaid ? { paymentStatus: PrismaPayStatus.PAID } : {}),
      },
    });

    if (params.markPaid) {
      await this.prisma.paymentTransaction.updateMany({
        where: { orderId },
        data: {
          status: PrismaPayStatus.PAID,
          confirmedByStaffId: staffUser.userId,
          paidAt: new Date(),
        },
      });
    }

    if (
      params.status === OrderStatus.COMPLETED &&
      existing.status !== PrismaOrderStatus.COMPLETED
    ) {
      await this.activateSmartPantryAndLoyalty(orderId);
    }

    return this.getOrderById(staffUser, orderId);
  }

  /**
   * Hủy đơn hàng & Tự động hoàn trả tồn kho về đúng chi nhánh (Rule 4.1.3)
   */
  async cancelOrder(user: RequestUser, orderId: string, reason: string): Promise<OrderCardDto> {
    const existing = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    if (!this.isStaff(user.role) && existing.customerId !== user.userId) {
      throw new ForbiddenException('Bạn không có quyền hủy đơn hàng này');
    }

    if (
      existing.status === PrismaOrderStatus.CANCELLED ||
      existing.status === PrismaOrderStatus.COMPLETED
    ) {
      throw new BadRequestException('Đơn hàng đã hoàn tất hoặc đã hủy trước đó');
    }

    await this.prisma.$transaction(async (tx) => {
      for (const item of existing.items) {
        await tx.branchInventory.updateMany({
          where: {
            branchId: existing.branchId,
            productId: item.productId,
          },
          data: {
            quantity: { increment: item.quantity },
          },
        });
      }

      await tx.order.update({
        where: { id: orderId },
        data: {
          status: PrismaOrderStatus.CANCELLED,
          note: existing.note ? `${existing.note} | Lý do hủy: ${reason}` : `Lý do hủy: ${reason}`,
        },
      });

      if (this.isStaff(user.role)) {
        await tx.auditLog.create({
          data: {
            actorUserId: user.userId,
            action: 'CANCEL_ORDER_RESTORE_STOCK',
            entityType: 'Order',
            entityId: orderId,
            metadataJson: { reason, restoredItemsCount: existing.items.length },
          },
        });
      }
    });

    return this.getOrderById(user, orderId);
  }

  // --------------------------------------------------------------------------
  // SMART PANTRY (ĐẾM NGƯỢC NGÀY HẾT HẠT / CÁT VỆ SINH)
  // --------------------------------------------------------------------------

  async listSmartPantryBowls(user: RequestUser, petId?: string): Promise<SmartPantryBowlDto[]> {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      return this.liveAdapter.listSmartPantryBowls(user);
    }
    const trackers = await this.prisma.smartPantryTracker.findMany({
      where: {
        isDepleted: false,
        ...(petId ? { petId } : {}),
        ...(this.isStaff(user.role)
          ? {}
          : {
              pet: {
                OR: [
                  { ownerId: user.userId },
                  { coOwners: { some: { userId: user.userId, acceptedAt: { not: null } } } },
                ],
              },
            }),
      },
      include: {
        pet: { select: { id: true, name: true } },
        product: { select: { id: true, sku: true, name: true } },
      },
      orderBy: { estimatedRunOutDate: 'asc' },
    });

    const nowMs = Date.now();
    return trackers.map((tr) => {
      const totalDurationMs = Math.max(
        86_400_000,
        tr.estimatedRunOutDate.getTime() - tr.purchasedAt.getTime(),
      );
      const remainingMs = Math.max(0, tr.estimatedRunOutDate.getTime() - nowMs);
      const daysLeft = Math.ceil(remainingMs / 86_400_000);
      const fillPercent = Math.min(
        100,
        Math.max(5, Math.round((remainingMs / totalDurationMs) * 100)),
      );

      return {
        id: tr.id,
        petId: tr.pet.id,
        petName: tr.pet.name,
        productId: tr.product.id,
        productSku: tr.product.sku,
        productName: tr.product.name,
        packageWeightGrams: tr.packageWeightGrams,
        dailyConsumptionGrams: tr.dailyConsumptionGrams,
        purchasedAt: tr.purchasedAt.toISOString(),
        estimatedRunOutDate: tr.estimatedRunOutDate.toISOString(),
        daysLeft,
        fillPercent,
        needsRefillAlert: daysLeft <= BUSINESS_RULES.SMART_PANTRY_ALERT_DAYS_LEFT,
      };
    });
  }

  private async activateSmartPantryAndLoyalty(orderId: string): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        forPet: true,
        items: { include: { product: true } },
      },
    });
    if (!order) return;

    const earnedCoins = Math.max(
      1,
      Math.floor(order.totalVnd / 10_000) * BUSINESS_RULES.PAW_COINS_PER_10K_VND,
    );

    await this.prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: order.customerId },
        data: { pawCoins: { increment: earnedCoins } },
      });

      await tx.pawCoinTransaction.create({
        data: {
          userId: order.customerId,
          type: PrismaCoinTx.EARN_SHOP,
          pointsDelta: earnedCoins,
          balanceAfter: updatedUser.pawCoins,
          referenceCode: order.orderCode,
          note: `Tích xu mua sắm Pet Shop (${order.orderCode})`,
        },
      });

      // Tự động đổ đầy bát Smart Pantry nếu đơn hàng có bao hạt hoặc túi cát vệ sinh!
      for (const item of order.items) {
        const prod = item.product;
        if (!prod.packageWeightGrams || !prod.dailyGramPerKg) continue;

        let targetPet = order.forPet;
        if (!targetPet) {
          targetPet = await tx.pet.findFirst({
            where: {
              ownerId: order.customerId,
              species: { in: prod.targetSpecies },
              isActive: true,
            },
          });
        }
        if (!targetPet) continue;

        // Tính tổng cân nặng các bé cùng loài trong nhà nếu gia đình nuôi nhiều bé ăn chung!
        const householdPets = await tx.pet.findMany({
          where: {
            ownerId: order.customerId,
            species: targetPet.species,
            isActive: true,
          },
        });
        const totalSpeciesWeightKg = Math.max(
          targetPet.weightKg,
          householdPets.reduce((sum, p) => sum + p.weightKg, 0),
        );

        const totalPackageGrams = prod.packageWeightGrams * item.quantity;
        const forecast = calculateSmartPantryForecast({
          packageWeightGrams: totalPackageGrams,
          petWeightKg: totalSpeciesWeightKg,
          dailyGramPerKg: prod.dailyGramPerKg,
        });

        await tx.smartPantryTracker.create({
          data: {
            petId: targetPet.id,
            productId: prod.id,
            orderId: order.id,
            packageWeightGrams: totalPackageGrams,
            dailyConsumptionGrams: forecast.dailyConsumptionGrams,
            purchasedAt: new Date(),
            estimatedRunOutDate: forecast.estimatedRunOutDate,
          },
        });
      }
    });
  }

  private mapOrderDto(order: {
    id: string;
    orderCode: string;
    branchId: string;
    branch: { name: string };
    customer: { fullName: string; phone: string };
    forPet: { name: string } | null;
    linkedAppointment: { bookingCode: string; estimatedEndAt: Date } | null;
    fulfillmentType: string;
    status: string;
    paymentMethod: string;
    paymentStatus: string;
    subtotalVnd: number;
    discountVnd: number;
    shippingFeeVnd: number;
    totalVnd: number;
    vietQrPayload: string | null;
    createdAt: Date;
    items: {
      productId: string;
      quantity: number;
      unitPriceVnd: number;
      safetyFlagSnapshot: string | null;
      product: { name: string };
    }[];
  }): OrderCardDto {
    let vietQrImageUrl: string | null = null;
    let vietQrTransferContent: string | null = null;
    if (order.vietQrPayload) {
      try {
        const parsed = JSON.parse(order.vietQrPayload) as {
          qrImageUrl?: string;
          transferContent?: string;
        };
        vietQrImageUrl = parsed.qrImageUrl ?? null;
        vietQrTransferContent = parsed.transferContent ?? null;
      } catch {
        // ignore
      }
    }

    return {
      id: order.id,
      orderCode: order.orderCode,
      branchId: order.branchId,
      branchName: order.branch.name,
      customerName: order.customer.fullName,
      customerPhone: order.customer.phone,
      forPetName: order.forPet?.name ?? null,
      linkedSpaBookingCode: order.linkedAppointment?.bookingCode ?? null,
      linkedSpaPickupTime: order.linkedAppointment?.estimatedEndAt.toISOString() ?? null,
      fulfillmentType: order.fulfillmentType as unknown as OrderFulfillmentType,
      status: order.status as unknown as OrderStatus,
      paymentMethod: order.paymentMethod as unknown as PaymentMethod,
      paymentStatus: order.paymentStatus as unknown as PaymentStatus,
      subtotalVnd: order.subtotalVnd,
      discountVnd: order.discountVnd,
      shippingFeeVnd: order.shippingFeeVnd,
      totalVnd: order.totalVnd,
      vietQrImageUrl,
      vietQrTransferContent,
      createdAt: order.createdAt.toISOString(),
      items: order.items.map((i) => ({
        productId: i.productId,
        productName: i.product.name,
        quantity: i.quantity,
        unitPriceVnd: i.unitPriceVnd,
        safetyFlagSnapshot: i.safetyFlagSnapshot,
      })),
    };
  }
}
