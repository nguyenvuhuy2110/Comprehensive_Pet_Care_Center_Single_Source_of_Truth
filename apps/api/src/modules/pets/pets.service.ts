import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  AllergyCategory,
  AllergySeverity,
  CoatLength,
  CoOwnerRole,
  CreatePetProfileInput,
  maskCustomerPhoneForRole,
  PetCardDto,
  PetGender,
  PetSpecies,
  PublicPetTagResponseDto,
  UserRole,
} from '@pawfect/shared';
import {
  AllergyCategory as PrismaAllergyCategory,
  AllergySeverity as PrismaAllergySeverity,
  CoatLength as PrismaCoatLength,
  PetGender as PrismaPetGender,
  PetSpecies as PrismaPetSpecies,
} from '@prisma/client';
import { randomBytes } from 'crypto';
import { RequestUser } from '../../common/auth/auth.decorators';
import { LiveModulesAdapterService } from '../../common/live-center/live-modules-adapter.service';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class PetsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly liveAdapter?: LiveModulesAdapterService,
  ) {}

  private isStaff(role: UserRole): boolean {
    return role !== UserRole.CUSTOMER;
  }

  private generateShortCode(prefix: string, name: string): string {
    const clean = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 6) || 'PET';
    const rand = randomBytes(2).toString('hex').toUpperCase();
    return `${prefix}-${clean}-${rand}`;
  }

  async listPets(user: RequestUser, search?: string): Promise<PetCardDto[]> {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      return this.liveAdapter.listPets(user, search);
    }
    const staffMode = this.isStaff(user.role);

    const pets = await this.prisma.pet.findMany({
      where: staffMode
        ? {
            isActive: true,
            ...(search
              ? {
                  OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { breed: { contains: search, mode: 'insensitive' } },
                    { qrTagCode: { contains: search, mode: 'insensitive' } },
                    { owner: { fullName: { contains: search, mode: 'insensitive' } } },
                    { owner: { phone: { contains: search } } },
                  ],
                }
              : {}),
          }
        : {
            isActive: true,
            OR: [
              { ownerId: user.userId },
              {
                coOwners: {
                  some: {
                    userId: user.userId,
                    acceptedAt: { not: null },
                  },
                },
              },
            ],
          },
      include: {
        owner: { select: { id: true, fullName: true, phone: true } },
        weightLogs: { orderBy: { recordedAt: 'asc' } },
        allergies: { orderBy: { createdAt: 'desc' } },
        coOwners: {
          include: { user: { select: { fullName: true, phone: true } } },
          orderBy: { createdAt: 'asc' },
        },
        achievements: {
          include: { badge: true },
        },
        groomingFormula: {
          include: { preferredStyle: true },
        },
        internalNotes: {
          include: { author: { select: { fullName: true } } },
          orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return pets.map((pet) => this.mapPetCardDto(pet, staffMode, user.role));
  }

  async getPetById(user: RequestUser, petId: string): Promise<PetCardDto> {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      return this.liveAdapter.getPetById(user, petId);
    }
    const staffMode = this.isStaff(user.role);
    const pet = await this.prisma.pet.findUnique({
      where: { id: petId },
      include: {
        owner: { select: { id: true, fullName: true, phone: true } },
        weightLogs: { orderBy: { recordedAt: 'asc' } },
        allergies: { orderBy: { createdAt: 'desc' } },
        coOwners: {
          include: { user: { select: { fullName: true, phone: true } } },
          orderBy: { createdAt: 'asc' },
        },
        achievements: { include: { badge: true } },
        groomingFormula: { include: { preferredStyle: true } },
        internalNotes: {
          include: { author: { select: { fullName: true } } },
          orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        },
      },
    });

    if (!pet || !pet.isActive) {
      throw new NotFoundException('Không tìm thấy hồ sơ thú cưng này');
    }

    if (!staffMode) {
      const hasAccess =
        pet.ownerId === user.userId ||
        pet.coOwners.some((c) => c.userId === user.userId && c.acceptedAt !== null);
      if (!hasAccess) {
        throw new ForbiddenException('Bạn không có quyền truy cập hồ sơ thú cưng của gia đình khác');
      }
    }

    return this.mapPetCardDto(pet, staffMode, user.role);
  }

  async createPet(user: RequestUser, input: CreatePetProfileInput): Promise<PetCardDto> {
    const qrTagCode = this.generateShortCode('PAWTAG', input.name);

    const created = await this.prisma.$transaction(async (tx) => {
      const pet = await tx.pet.create({
        data: {
          ownerId: user.userId,
          name: input.name,
          species: input.species as unknown as PrismaPetSpecies,
          breed: input.breed,
          gender: input.gender as unknown as PrismaPetGender,
          birthDate: input.birthDate ? new Date(input.birthDate) : null,
          weightKg: input.weightKg,
          coatLength: input.coatLength as unknown as PrismaCoatLength,
          isNeutered: input.isNeutered,
          personalityTags: input.personalityTags,
          qrTagCode,
        },
      });

      await tx.petWeightLog.create({
        data: {
          petId: pet.id,
          weightKg: input.weightKg,
          note: 'Cân nặng khởi tạo hồ sơ Pet ID',
        },
      });

      return pet;
    });

    return this.getPetById(user, created.id);
  }

  async updatePet(
    user: RequestUser,
    petId: string,
    input: {
      name?: string;
      breed?: string;
      gender?: PetGender;
      birthDate?: string | null;
      weightKg?: number;
      coatLength?: CoatLength;
      isNeutered?: boolean;
      equippedFrameCode?: string | null;
      personalityTags?: string[];
      emergencyContactNote?: string | null;
    },
  ): Promise<PetCardDto> {
    await this.getPetById(user, petId);

    await this.prisma.pet.update({
      where: { id: petId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.breed !== undefined ? { breed: input.breed } : {}),
        ...(input.gender !== undefined
          ? { gender: input.gender as unknown as PrismaPetGender }
          : {}),
        ...(input.birthDate !== undefined
          ? { birthDate: input.birthDate ? new Date(input.birthDate) : null }
          : {}),
        ...(input.weightKg !== undefined ? { weightKg: input.weightKg } : {}),
        ...(input.coatLength !== undefined
          ? { coatLength: input.coatLength as unknown as PrismaCoatLength }
          : {}),
        ...(input.isNeutered !== undefined ? { isNeutered: input.isNeutered } : {}),
        ...(input.equippedFrameCode !== undefined
          ? { equippedFrameCode: input.equippedFrameCode }
          : {}),
        ...(input.personalityTags !== undefined ? { personalityTags: input.personalityTags } : {}),
        ...(input.emergencyContactNote !== undefined
          ? { emergencyContactNote: input.emergencyContactNote }
          : {}),
      },
    });

    return this.getPetById(user, petId);
  }

  async addWeightLog(
    user: RequestUser,
    petId: string,
    weightKg: number,
    note?: string,
  ): Promise<PetCardDto> {
    await this.getPetById(user, petId);

    await this.prisma.$transaction([
      this.prisma.petWeightLog.create({
        data: { petId, weightKg, note: note ?? null },
      }),
      this.prisma.pet.update({
        where: { id: petId },
        data: { weightKg },
      }),
    ]);

    return this.getPetById(user, petId);
  }

  async addAllergy(
    user: RequestUser,
    petId: string,
    input: {
      category: AllergyCategory;
      allergenName: string;
      severity: AllergySeverity;
      reactionNote?: string;
    },
  ): Promise<PetCardDto> {
    await this.getPetById(user, petId);

    await this.prisma.petAllergy.create({
      data: {
        petId,
        category: input.category as unknown as PrismaAllergyCategory,
        allergenName: input.allergenName,
        severity: input.severity as unknown as PrismaAllergySeverity,
        reactionNote: input.reactionNote ?? null,
      },
    });

    return this.getPetById(user, petId);
  }

  async removeAllergy(user: RequestUser, petId: string, allergyId: string): Promise<PetCardDto> {
    await this.getPetById(user, petId);
    await this.prisma.petAllergy.deleteMany({
      where: { id: allergyId, petId },
    });
    return this.getPetById(user, petId);
  }

  // --------------------------------------------------------------------------
  // CHẾ ĐỘ "BA MẸ CÙNG CHĂM" (FAMILY CO-OWNERSHIP)
  // --------------------------------------------------------------------------

  async createCoOwnerInvite(user: RequestUser, petId: string, relationLabel: string) {
    const pet = await this.prisma.pet.findUnique({ where: { id: petId } });
    if (!pet) {
      throw new NotFoundException('Không tìm thấy thú cưng');
    }
    if (!this.isStaff(user.role) && pet.ownerId !== user.userId) {
      throw new ForbiddenException('Chỉ chủ sở hữu chính của bé mới có thể tạo mã mời gia đình');
    }

    const inviteCode = this.generateShortCode('FAM', pet.name);
    return this.prisma.petCoOwner.create({
      data: {
        petId,
        relationLabel,
        inviteCode,
      },
    });
  }

  async acceptCoOwnerInvite(user: RequestUser, inviteCode: string): Promise<PetCardDto> {
    const invite = await this.prisma.petCoOwner.findUnique({
      where: { inviteCode: inviteCode.trim().toUpperCase() },
      include: { pet: true },
    });

    if (!invite) {
      throw new NotFoundException('Mã mời gia đình không tồn tại hoặc đã hết hiệu lực');
    }

    if (invite.pet.ownerId === user.userId) {
      throw new BadRequestException('Bạn đã là chủ sở hữu chính của bé rồi!');
    }

    if (invite.acceptedAt && invite.userId && invite.userId !== user.userId) {
      throw new BadRequestException('Mã mời này đã được một thành viên khác sử dụng');
    }

    await this.prisma.petCoOwner.update({
      where: { id: invite.id },
      data: {
        userId: user.userId,
        acceptedAt: new Date(),
      },
    });

    const member = await this.prisma.user.findUnique({ where: { id: user.userId } });
    await this.prisma.notification.create({
      data: {
        userId: invite.pet.ownerId,
        title: `🐾 Gia đình ${invite.pet.name} có thêm thành viên!`,
        body: `${member?.fullName ?? 'Người thân'} (${invite.relationLabel}) đã tham gia chế độ Ba Mẹ Cùng Chăm cho bé ${invite.pet.name}.`,
        category: 'FAMILY_CO_OWNER',
      },
    });

    return this.getPetById(user, invite.petId);
  }

  // --------------------------------------------------------------------------
  // GHI CHÚ AN TOÀN NỘI BỘ (CHỈ NHÂN VIÊN / BÁC SĨ / ADMIN — ẨN VỚI KHÁCH HÀNG)
  // --------------------------------------------------------------------------

  async addInternalNote(
    staffUser: RequestUser,
    petId: string,
    input: { warningTag: string; content: string; isPinned: boolean },
  ) {
    if (!this.isStaff(staffUser.role)) {
      throw new ForbiddenException('Chỉ nhân sự trung tâm mới được thao tác ghi chú nội bộ');
    }

    const note = await this.prisma.petInternalNote.create({
      data: {
        petId,
        authorId: staffUser.userId,
        warningTag: input.warningTag,
        content: input.content,
        isPinned: input.isPinned,
      },
      include: { author: { select: { fullName: true } } },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: staffUser.userId,
        action: 'ADD_PET_INTERNAL_NOTE',
        entityType: 'Pet',
        entityId: petId,
        metadataJson: { warningTag: input.warningTag },
      },
    });

    return {
      id: note.id,
      warningTag: note.warningTag,
      content: note.content,
      isPinned: note.isPinned,
      authorName: note.author.fullName,
      createdAt: note.createdAt.toISOString(),
    };
  }

  // --------------------------------------------------------------------------
  // QUÉT VÒNG CỔ QR CHỐNG THẤT LẠC CÔNG KHAI (PUBLIC SMART PET TAG)
  // --------------------------------------------------------------------------

  async getPublicPetTag(code: string): Promise<PublicPetTagResponseDto> {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      return this.liveAdapter.getPublicPetTag(code);
    }
    const pet = await this.prisma.pet.findUnique({
      where: { qrTagCode: code.trim().toUpperCase() },
      include: {
        owner: { select: { fullName: true, phone: true } },
        coOwners: {
          where: { acceptedAt: { not: null }, userId: { not: null } },
          include: { user: { select: { fullName: true, phone: true } } },
        },
        allergies: true,
      },
    });

    if (!pet || !pet.isActive) {
      throw new NotFoundException('Mã vòng cổ QR này chưa được kích hoạt trên hệ thống Pawfect Care');
    }

    const branches = await this.prisma.branch.findMany({
      where: { isActive: true },
      select: { name: true, phone: true, address: true },
      take: 3,
    });

    const familyContacts = [
      {
        label: 'Chủ nuôi chính',
        displayName: pet.owner.fullName,
        phone: pet.owner.phone,
      },
      ...pet.coOwners
        .filter((c) => c.user !== null)
        .map((c) => ({
          label: c.relationLabel,
          displayName: c.user!.fullName,
          phone: c.user!.phone,
        })),
    ];

    return {
      qrTagCode: pet.qrTagCode,
      petName: pet.name,
      species: pet.species as unknown as PetSpecies,
      breed: pet.breed,
      gender: pet.gender as unknown as PetGender,
      weightKg: pet.weightKg,
      avatarUrl: pet.avatarUrl,
      equippedFrameCode: pet.equippedFrameCode,
      emergencyContactNote: pet.emergencyContactNote,
      criticalAllergies: pet.allergies.map((a) => `${a.allergenName} (${a.severity})`),
      familyContacts,
      supportClinics: branches,
    };
  }

  async reportFoundPetLocation(
    code: string,
    input: {
      finderName?: string;
      finderPhone: string;
      latitude?: number | null;
      longitude?: number | null;
      message?: string;
    },
  ) {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      return this.liveAdapter.reportFoundPetLocation(code, {
        finderName: input.finderName,
        finderPhone: input.finderPhone,
        note: input.message || 'Đã tìm thấy bé đi lạc',
        latitude: input.latitude,
        longitude: input.longitude,
      });
    }
    const pet = await this.prisma.pet.findUnique({
      where: { qrTagCode: code.trim().toUpperCase() },
      include: {
        coOwners: {
          where: { acceptedAt: { not: null }, userId: { not: null } },
        },
      },
    });

    if (!pet) {
      throw new NotFoundException('Không tìm thấy mã vòng cổ QR');
    }

    const mapsLink =
      input.latitude != null && input.longitude != null
        ? `https://maps.google.com/?q=${input.latitude},${input.longitude}`
        : null;

    const recipientIds = Array.from(
      new Set([pet.ownerId, ...pet.coOwners.map((c) => c.userId!).filter(Boolean)]),
    );

    const notificationBody = [
      `Người nhặt được: ${input.finderName || 'Người tốt bụng'} (SĐT: ${input.finderPhone}).`,
      input.message ? `Lời nhắn: "${input.message}".` : '',
      mapsLink ? `Định vị GPS: ${mapsLink}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    await this.prisma.notification.createMany({
      data: recipientIds.map((uid) => ({
        userId: uid,
        title: `🆘 Có người vừa quét vòng cổ QR của bé ${pet.name}!`,
        body: notificationBody,
        category: 'LOST_PET_QR_SCAN',
        deepLink: mapsLink,
      })),
    });

    return {
      sentToFamilyCount: recipientIds.length,
      mapsLink,
      message: `Cảm ơn bạn rất nhiều! Đã gửi thông báo khẩn và định vị tới ${recipientIds.length} thành viên gia đình bé ${pet.name}.`,
    };
  }

  private mapPetCardDto(
    pet: {
      id: string;
      ownerId: string;
      name: string;
      species: string;
      breed: string;
      gender: string;
      birthDate: Date | null;
      weightKg: number;
      coatLength: string;
      isNeutered: boolean;
      avatarUrl: string | null;
      equippedFrameCode: string | null;
      personalityTags: string[];
      qrTagCode: string;
      emergencyContactNote: string | null;
      owner: { fullName: string; phone: string };
      weightLogs: { id: string; weightKg: number; recordedAt: Date; note: string | null }[];
      allergies: {
        id: string;
        category: string;
        allergenName: string;
        severity: string;
        reactionNote: string | null;
      }[];
      coOwners: {
        id: string;
        relationLabel: string;
        role: string;
        inviteCode: string;
        acceptedAt: Date | null;
        user: { fullName: string; phone: string } | null;
      }[];
      achievements: { badge: { code: string; name: string; iconEmoji: string } }[];
      groomingFormula?: {
        backBladeMm: string | null;
        faceTailNote: string | null;
        preferredStyle?: { name: string } | null;
      } | null;
      internalNotes?:
        | {
            id: string;
            warningTag: string;
            content: string;
            isPinned: boolean;
            createdAt: Date;
            author: { fullName: string };
          }[]
        | false;
    },
    includeInternalNotes: boolean,
    viewerRole: UserRole = UserRole.CUSTOMER,
  ): PetCardDto {
    const formulaSummary = pet.groomingFormula
      ? [
          pet.groomingFormula.preferredStyle?.name,
          pet.groomingFormula.backBladeMm,
          pet.groomingFormula.faceTailNote,
        ]
          .filter(Boolean)
          .join(' • ')
      : null;

    return {
      id: pet.id,
      ownerId: pet.ownerId,
      ownerName: pet.owner.fullName,
      ownerPhone: maskCustomerPhoneForRole(pet.owner.phone, viewerRole),
      name: pet.name,
      species: pet.species as unknown as PetSpecies,
      breed: pet.breed,
      gender: pet.gender as unknown as PetGender,
      birthDate: pet.birthDate ? pet.birthDate.toISOString() : null,
      weightKg: pet.weightKg,
      coatLength: pet.coatLength as unknown as CoatLength,
      isNeutered: pet.isNeutered,
      avatarUrl: pet.avatarUrl,
      equippedFrameCode: pet.equippedFrameCode,
      personalityTags: pet.personalityTags,
      qrTagCode: pet.qrTagCode,
      emergencyContactNote: pet.emergencyContactNote,
      weightLogs: pet.weightLogs.map((w) => ({
        id: w.id,
        weightKg: w.weightKg,
        recordedAt: w.recordedAt.toISOString(),
        note: w.note,
      })),
      allergies: pet.allergies.map((a) => ({
        id: a.id,
        category: a.category as unknown as AllergyCategory,
        allergenName: a.allergenName,
        severity: a.severity as unknown as AllergySeverity,
        reactionNote: a.reactionNote,
      })),
      coOwners: pet.coOwners.map((c) => ({
        id: c.id,
        relationLabel: c.relationLabel,
        role: c.role as unknown as CoOwnerRole,
        inviteCode: c.inviteCode,
        acceptedAt: c.acceptedAt ? c.acceptedAt.toISOString() : null,
        memberName: c.user?.fullName ?? null,
        memberPhone: c.user?.phone ? maskCustomerPhoneForRole(c.user.phone, viewerRole) : null,
      })),
      unlockedBadges: pet.achievements.map((ach) => ({
        code: ach.badge.code,
        name: ach.badge.name,
        iconEmoji: ach.badge.iconEmoji,
      })),
      preferredStyleSummary: formulaSummary,
      // QUY TẮC BẢO MẬT 4.1.5: Tuyệt đối không trả internalNotes về cho CUSTOMER
      internalNotes:
        includeInternalNotes && Array.isArray(pet.internalNotes)
          ? pet.internalNotes.map((n) => ({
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
