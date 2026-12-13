import {
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  AuthProvider,
  CustomerAddressDto,
  CustomerFullProfileDto,
  MembershipTier,
  UpdateCustomerProfileInput,
  UpsertCustomerAddressInput,
  UserRole,
} from '@pawfect/shared';
import { LiveCenterStoreService } from '../../common/live-center/live-center.store';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class CustomerProfileService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly liveStore?: LiveCenterStoreService,
  ) {}

  private get useLiveStore(): boolean {
    return Boolean(this.liveStore && this.prisma.isDatabaseConnected === false);
  }

  async getMyFullProfile(userId: string): Promise<CustomerFullProfileDto> {
    if (this.useLiveStore) {
      return this.liveStore!.getCustomerFullProfile(userId);
    }
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        defaultBranch: { select: { name: true } },
        savedAddresses: {
          orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
        },
        _count: {
          select: {
            ownedPets: { where: { isActive: true } },
            coOwnedPets: { where: { acceptedAt: { not: null } } },
            customerAppointments: { where: { status: 'COMPLETED' } },
            orders: { where: { status: { not: 'CANCELLED' } } },
            comboPasses: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Không tìm thấy hồ sơ khách hàng');
    }

    return {
      id: user.id,
      phone: user.phone,
      isPhoneVerified: user.isPhoneVerified,
      needsPhoneOnboarding: !user.isPhoneVerified || user.phone.startsWith('G-'),
      email: user.email,
      googleLinked: Boolean(user.googleId),
      authProvider: user.authProvider as unknown as AuthProvider,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      birthDate: user.birthDate ? user.birthDate.toISOString() : null,
      defaultBranchId: user.defaultBranchId,
      defaultBranchName: user.defaultBranch?.name ?? null,
      role: user.role as unknown as UserRole,
      membershipTier: user.membershipTier as unknown as MembershipTier,
      pawCoins: user.pawCoins,
      notifyMedication: user.notifyMedication,
      notifySmartPantry: user.notifySmartPantry,
      notifySpaRealtime: user.notifySpaRealtime,
      createdAt: user.createdAt.toISOString(),
      lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
      savedAddresses: user.savedAddresses.map((addr) => this.mapAddressDto(addr)),
      stats: {
        ownedPetsCount: user._count.ownedPets,
        coOwnedPetsCount: user._count.coOwnedPets,
        completedSpaAndVetCount: user._count.customerAppointments,
        totalOrdersCount: user._count.orders,
        activeComboPassesCount: user._count.comboPasses,
      },
    };
  }

  async updateMyProfile(
    userId: string,
    input: UpdateCustomerProfileInput,
  ): Promise<CustomerFullProfileDto> {
    if (this.useLiveStore) {
      return this.liveStore!.updateCustomerProfile(userId, input);
    }
    if (input.phone) {
      const conflictPhone = await this.prisma.user.findFirst({
        where: {
          phone: input.phone,
          id: { not: userId },
        },
      });
      if (conflictPhone) {
        throw new ConflictException('Số điện thoại này đã thuộc về một tài khoản khác');
      }
    }

    if (input.email) {
      const conflictEmail = await this.prisma.user.findFirst({
        where: {
          email: input.email.toLowerCase(),
          id: { not: userId },
        },
      });
      if (conflictEmail) {
        throw new ConflictException('Email này đã thuộc về một tài khoản khác');
      }
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.phone !== undefined
          ? { phone: input.phone, isPhoneVerified: true }
          : {}),
        ...(input.email !== undefined
          ? { email: input.email ? input.email.toLowerCase() : null }
          : {}),
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
        ...(input.birthDate !== undefined
          ? { birthDate: input.birthDate ? new Date(input.birthDate) : null }
          : {}),
        ...(input.defaultBranchId !== undefined
          ? { defaultBranchId: input.defaultBranchId || null }
          : {}),
        ...(input.notifyMedication !== undefined
          ? { notifyMedication: input.notifyMedication }
          : {}),
        ...(input.notifySmartPantry !== undefined
          ? { notifySmartPantry: input.notifySmartPantry }
          : {}),
        ...(input.notifySpaRealtime !== undefined
          ? { notifySpaRealtime: input.notifySpaRealtime }
          : {}),
      },
    });

    return this.getMyFullProfile(userId);
  }

  async addSavedAddress(
    userId: string,
    input: UpsertCustomerAddressInput,
  ): Promise<CustomerAddressDto[]> {
    if (this.useLiveStore) {
      return this.liveStore!.addSavedAddress(userId, input);
    }
    const existingCount = await this.prisma.customerAddress.count({ where: { userId } });
    const makeDefault = input.isDefault || existingCount === 0;

    await this.prisma.$transaction(async (tx) => {
      if (makeDefault) {
        await tx.customerAddress.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }

      await tx.customerAddress.create({
        data: {
          userId,
          label: input.label,
          recipientName: input.recipientName,
          recipientPhone: input.recipientPhone,
          fullAddress: input.fullAddress,
          wardDistrict: input.wardDistrict ?? null,
          city: input.city,
          note: input.note ?? null,
          isDefault: makeDefault,
        },
      });
    });

    const profile = await this.getMyFullProfile(userId);
    return profile.savedAddresses;
  }

  async updateSavedAddress(
    userId: string,
    addressId: string,
    input: UpsertCustomerAddressInput,
  ): Promise<CustomerAddressDto[]> {
    if (this.useLiveStore) {
      return this.liveStore!.updateSavedAddress(userId, addressId, input);
    }
    const existing = await this.prisma.customerAddress.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy địa chỉ đã lưu');
    }

    await this.prisma.$transaction(async (tx) => {
      if (input.isDefault) {
        await tx.customerAddress.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      }

      await tx.customerAddress.update({
        where: { id: addressId },
        data: {
          label: input.label,
          recipientName: input.recipientName,
          recipientPhone: input.recipientPhone,
          fullAddress: input.fullAddress,
          wardDistrict: input.wardDistrict ?? null,
          city: input.city,
          note: input.note ?? null,
          isDefault: input.isDefault,
        },
      });
    });

    const profile = await this.getMyFullProfile(userId);
    return profile.savedAddresses;
  }

  async deleteSavedAddress(userId: string, addressId: string): Promise<CustomerAddressDto[]> {
    if (this.useLiveStore) {
      return this.liveStore!.deleteSavedAddress(userId, addressId);
    }
    const existing = await this.prisma.customerAddress.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy địa chỉ cần xóa');
    }

    await this.prisma.customerAddress.delete({ where: { id: addressId } });

    if (existing.isDefault) {
      const latest = await this.prisma.customerAddress.findFirst({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
      });
      if (latest) {
        await this.prisma.customerAddress.update({
          where: { id: latest.id },
          data: { isDefault: true },
        });
      }
    }

    const profile = await this.getMyFullProfile(userId);
    return profile.savedAddresses;
  }

  private mapAddressDto(addr: {
    id: string;
    label: string;
    recipientName: string;
    recipientPhone: string;
    fullAddress: string;
    wardDistrict: string | null;
    city: string;
    note: string | null;
    isDefault: boolean;
  }): CustomerAddressDto {
    return {
      id: addr.id,
      label: addr.label,
      recipientName: addr.recipientName,
      recipientPhone: addr.recipientPhone,
      fullAddress: addr.fullAddress,
      wardDistrict: addr.wardDistrict,
      city: addr.city,
      note: addr.note,
      isDefault: addr.isDefault,
    };
  }
}
