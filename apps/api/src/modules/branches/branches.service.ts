import { ConflictException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { BranchSummaryDto, UpsertBranchInput } from '@pawfect/shared';
import { LiveCenterStoreService } from '../../common/live-center/live-center.store';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class BranchesService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly liveStore?: LiveCenterStoreService,
  ) {}

  private get useLiveStore(): boolean {
    return Boolean(this.liveStore && this.prisma.isDatabaseConnected === false);
  }

  async listBranches(includeInactive = false): Promise<BranchSummaryDto[]> {
    if (this.useLiveStore) {
      const list = this.liveStore!.listBranches();
      return includeInactive ? list : list.filter((b) => b.isActive);
    }
    const branches = await this.prisma.branch.findMany({
      where: includeInactive ? undefined : { isActive: true },
      include: { _count: { select: { staffProfiles: true } } },
      orderBy: { createdAt: 'asc' },
    });

    return branches.map((b) => ({
      id: b.id,
      code: b.code,
      name: b.name,
      phone: b.phone,
      email: b.email,
      address: b.address,
      city: b.city,
      openTime: b.openTime,
      closeTime: b.closeTime,
      maxBathTubs: b.maxBathTubs,
      maxGroomingTables: b.maxGroomingTables,
      maxVetRooms: b.maxVetRooms,
      maxHotelCages: b.maxHotelCages,
      isActive: b.isActive,
      staffCount: b._count.staffProfiles,
    }));
  }

  async getBranchDetail(branchId: string) {
    const branch = await this.prisma.branch.findUnique({
      where: { id: branchId },
      include: {
        staffProfiles: {
          include: {
            user: {
              select: { id: true, fullName: true, avatarUrl: true, role: true, phone: true },
            },
          },
        },
      },
    });

    if (!branch) {
      throw new NotFoundException('Không tìm thấy chi nhánh yêu cầu');
    }
    return branch;
  }

  async createBranch(actorUserId: string, input: UpsertBranchInput) {
    if (this.useLiveStore) {
      return this.liveStore!.createBranch(input);
    }
    const existing = await this.prisma.branch.findUnique({ where: { code: input.code } });
    if (existing) {
      throw new ConflictException(`Mã chi nhánh ${input.code} đã tồn tại`);
    }

    const created = await this.prisma.branch.create({
      data: {
        code: input.code,
        name: input.name,
        phone: input.phone,
        email: input.email ?? null,
        address: input.address,
        city: input.city,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        openTime: input.openTime,
        closeTime: input.closeTime,
        lunchStartTime: input.lunchStartTime ?? '12:00',
        lunchEndTime: input.lunchEndTime ?? '13:00',
        maxBathTubs: input.maxBathTubs,
        maxGroomingTables: input.maxGroomingTables,
        maxVetRooms: input.maxVetRooms,
        maxHotelCages: input.maxHotelCages,
        isActive: input.isActive,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId,
        action: 'CREATE_BRANCH',
        entityType: 'Branch',
        entityId: created.id,
        metadataJson: { code: created.code, name: created.name },
      },
    });

    return created;
  }

  async updateBranch(actorUserId: string, branchId: string, input: Partial<UpsertBranchInput>) {
    await this.getBranchDetail(branchId);
    const updated = await this.prisma.branch.update({
      where: { id: branchId },
      data: input,
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId,
        action: 'UPDATE_BRANCH',
        entityType: 'Branch',
        entityId: updated.id,
        metadataJson: input,
      },
    });

    return updated;
  }

  async listAllStaff() {
    return this.prisma.user.findMany({
      where: {
        role: { in: ['ADMIN', 'RECEPTIONIST', 'GROOMER', 'VET'] },
      },
      select: {
        id: true,
        fullName: true,
        phone: true,
        email: true,
        role: true,
        isActive: true,
        staffProfile: {
          include: {
            branch: { select: { id: true, code: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }
}
