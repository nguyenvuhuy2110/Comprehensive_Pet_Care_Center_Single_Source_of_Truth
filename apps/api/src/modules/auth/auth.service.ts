import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AuthTokensResponseDto,
  AuthUserProfileDto,
  CreateStaffAccountInput,
  GoogleSignInInput,
  LoginInput,
  MembershipTier,
  RegisterCustomerInput,
  StaffAccountSummaryDto,
  UpdateStaffStatusInput,
  UserRole,
} from '@pawfect/shared';
import { AuthProvider as PrismaAuthProvider, UserRole as PrismaRole } from '@prisma/client';
import { randomBytes } from 'crypto';
import { AuthRateLimiterService } from '../../common/auth/auth-rate-limiter.service';
import { JwtTokenService } from '../../common/auth/jwt-token.service';
import { hashPassword, sha256Hex, verifyPassword } from '../../common/auth/password.util';
import { LiveCenterStoreService } from '../../common/live-center/live-center.store';
import { PrismaService } from '../../common/prisma/prisma.service';

interface VerifiedGoogleIdentity {
  googleId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtTokens: JwtTokenService,
    private readonly rateLimiter: AuthRateLimiterService,
    private readonly config: ConfigService,
    @Optional() private readonly liveStore?: LiveCenterStoreService,
  ) {}

  private get useLiveStore(): boolean {
    return Boolean(this.liveStore && this.prisma.isDatabaseConnected === false);
  }

  private readonly userWithStaffInclude = {
    staffProfile: {
      include: {
        branch: { select: { name: true } },
      },
    },
  };

  async registerCustomer(input: RegisterCustomerInput): Promise<AuthTokensResponseDto> {
    if (this.useLiveStore) {
      return this.liveStore!.registerCustomer(input);
    }
    const existingPhone = await this.prisma.user.findUnique({ where: { phone: input.phone } });
    if (existingPhone) {
      throw new ConflictException('Số điện thoại này đã được đăng ký tài khoản');
    }

    if (input.email) {
      const existingEmail = await this.prisma.user.findUnique({
        where: { email: input.email.toLowerCase() },
      });
      if (existingEmail) {
        throw new ConflictException('Địa chỉ Email này đã được sử dụng');
      }
    }

    const user = await this.prisma.user.create({
      data: {
        phone: input.phone,
        isPhoneVerified: true,
        email: input.email ? input.email.toLowerCase() : null,
        authProvider: PrismaAuthProvider.LOCAL,
        passwordHash: hashPassword(input.password),
        fullName: input.fullName,
        role: PrismaRole.CUSTOMER,
        lastLoginAt: new Date(),
      },
      include: this.userWithStaffInclude,
    });

    return this.issueTokensForUser(user);
  }

  async login(input: LoginInput, clientIp = 'unknown'): Promise<AuthTokensResponseDto> {
    if (this.useLiveStore) {
      return this.liveStore!.login(input, clientIp);
    }
    const identifier = input.identifier.trim();
    const rateKey = `${clientIp}:${identifier}`;
    this.rateLimiter.assertNotLocked(rateKey);

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ phone: identifier }, { email: identifier.toLowerCase() }],
      },
      include: this.userWithStaffInclude,
    });

    if (!user || !user.isActive || !verifyPassword(input.password, user.passwordHash)) {
      this.rateLimiter.recordFailure(rateKey);
      throw new UnauthorizedException('Số điện thoại/Email hoặc mật khẩu không chính xác');
    }

    this.rateLimiter.reset(rateKey);

    // Tự động nâng cấp hash cũ demo_sha256$ lên scrypt$ có muối bảo mật ngay khi đăng nhập thành công!
    const shouldUpgradeLegacyHash = user.passwordHash.startsWith('demo_sha256$');
    if (shouldUpgradeLegacyHash) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: hashPassword(input.password) },
      });
    }

    return this.issueTokensForUser(user);
  }

  // --------------------------------------------------------------------------
  // GOOGLE OAUTH 2.0 SIGN-IN & SMART ACCOUNT LINKING
  // --------------------------------------------------------------------------

  async signInWithGoogle(input: GoogleSignInInput): Promise<AuthTokensResponseDto> {
    if (this.useLiveStore) {
      return this.liveStore!.signInWithGoogle(input);
    }
    const googleIdentity = await this.verifyGoogleIdentity(input);

    // 1. Tìm tài khoản đã gắn googleId hoặc trùng địa chỉ Email đã đăng ký trước đó
    let user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { googleId: googleIdentity.googleId },
          { email: googleIdentity.email.toLowerCase() },
        ],
      },
      include: this.userWithStaffInclude,
    });

    if (user) {
      if (!user.isActive) {
        throw new ForbiddenException('Tài khoản này đã bị tạm khóa bởi quản trị viên');
      }
      // Tự động liên kết googleId & cập nhật ảnh đại diện Google nếu tài khoản cũ chưa có ảnh
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId ?? googleIdentity.googleId,
          avatarUrl: user.avatarUrl ?? googleIdentity.avatarUrl,
          lastLoginAt: new Date(),
        },
        include: this.userWithStaffInclude,
      });
      return this.issueTokensForUser(user);
    }

    // 2. Khách mới hoàn toàn đăng nhập bằng Google lần đầu -> Tạo hồ sơ CUSTOMER bền vững
    const placeholderPhone = `G-${randomBytes(4).toString('hex').toUpperCase()}`;
    const createdUser = await this.prisma.user.create({
      data: {
        phone: placeholderPhone,
        isPhoneVerified: false, // Nhắc khách bổ sung SĐT nhận thông báo đón bé ở màn Onboarding
        email: googleIdentity.email.toLowerCase(),
        googleId: googleIdentity.googleId,
        authProvider: PrismaAuthProvider.GOOGLE,
        passwordHash: hashPassword(randomBytes(24).toString('hex')),
        fullName: googleIdentity.fullName,
        avatarUrl: googleIdentity.avatarUrl,
        role: PrismaRole.CUSTOMER,
        pawCoins: 30, // Thưởng chào mừng +30 Paw Coins cho thành viên mới
        lastLoginAt: new Date(),
      },
      include: this.userWithStaffInclude,
    });

    return this.issueTokensForUser(createdUser);
  }

  private async verifyGoogleIdentity(input: GoogleSignInInput): Promise<VerifiedGoogleIdentity> {
    if (input.idToken) {
      const res = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(input.idToken)}`,
      );
      if (!res.ok) {
        throw new UnauthorizedException('Google ID Token không hợp lệ hoặc đã hết hạn');
      }
      const payload = (await res.json()) as {
        sub?: string;
        email?: string;
        email_verified?: string | boolean;
        name?: string;
        picture?: string;
        aud?: string;
      };

      const expectedClientIds = this.config
        .get<string>('GOOGLE_CLIENT_IDS', '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (
        expectedClientIds.length > 0 &&
        (!payload.aud || !expectedClientIds.includes(payload.aud))
      ) {
        throw new UnauthorizedException('Google Token không thuộc ứng dụng Pawfect Care');
      }

      if (!payload.sub || !payload.email) {
        throw new UnauthorizedException('Không đọc được hồ sơ Email từ tài khoản Google');
      }

      return {
        googleId: payload.sub,
        email: payload.email.toLowerCase(),
        fullName: payload.name || payload.email.split('@')[0],
        avatarUrl: payload.picture ?? null,
      };
    }

    if (input.googleAccessToken) {
      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${input.googleAccessToken}` },
      });
      if (!res.ok) {
        throw new UnauthorizedException('Google Access Token không hợp lệ hoặc đã hết hạn');
      }
      const profile = (await res.json()) as {
        sub?: string;
        email?: string;
        name?: string;
        picture?: string;
      };
      if (!profile.sub || !profile.email) {
        throw new UnauthorizedException('Tài khoản Google không cung cấp địa chỉ Email hợp lệ');
      }
      return {
        googleId: profile.sub,
        email: profile.email.toLowerCase(),
        fullName: profile.name || profile.email.split('@')[0],
        avatarUrl: profile.picture ?? null,
      };
    }

    // Chế độ Dev/Sandbox chỉ mở khi NODE_ENV !== 'production' để test ngay trên Expo Go khi chưa điền GOOGLE_CLIENT_ID
    const nodeEnv = this.config.get<string>('NODE_ENV', 'development');
    if (input.devMockGoogleProfile && nodeEnv !== 'production') {
      return {
        googleId: input.devMockGoogleProfile.googleId,
        email: input.devMockGoogleProfile.email.toLowerCase(),
        fullName: input.devMockGoogleProfile.fullName,
        avatarUrl: input.devMockGoogleProfile.avatarUrl ?? null,
      };
    }

    throw new BadRequestException('Vui lòng cung cấp Google ID Token hoặc Google Access Token');
  }

  // --------------------------------------------------------------------------
  // REFRESH, LOGOUT & PASSWORD MANAGEMENT
  // --------------------------------------------------------------------------

  async refreshTokens(refreshToken: string): Promise<AuthTokensResponseDto> {
    if (this.useLiveStore) {
      return this.liveStore!.refreshTokens(refreshToken);
    }
    const claims = this.jwtTokens.verifyRefreshToken(refreshToken);
    const user = await this.prisma.user.findUnique({
      where: { id: claims.sub },
      include: this.userWithStaffInclude,
    });

    if (!user || !user.isActive || !user.refreshTokenHash) {
      throw new UnauthorizedException('Phiên làm mới không hợp lệ');
    }

    if (user.refreshTokenHash !== sha256Hex(refreshToken)) {
      throw new UnauthorizedException('Refresh token đã được thu hồi hoặc thay thế');
    }

    return this.issueTokensForUser(user);
  }

  async logout(userId: string): Promise<{ message: string }> {
    if (this.useLiveStore) {
      return this.liveStore!.logout(userId);
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });
    return { message: 'Đăng xuất an toàn thành công' };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    if (this.useLiveStore) {
      return this.liveStore!.changePassword(userId, currentPassword, newPassword);
    }
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
      throw new BadRequestException('Mật khẩu hiện tại không đúng');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: hashPassword(newPassword),
        refreshTokenHash: null,
      },
    });

    return { message: 'Đổi mật khẩu thành công' };
  }

  async getMe(userId: string): Promise<AuthUserProfileDto> {
    if (this.useLiveStore) {
      return this.liveStore!.getMe(userId);
    }
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: this.userWithStaffInclude,
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Không tìm thấy thông tin tài khoản');
    }

    return this.mapUserDto(user);
  }

  // --------------------------------------------------------------------------
  // STAFF ACCOUNT PROVISIONING & RBAC MANAGEMENT (CHỈ DÀNH CHO CHỦ CHUỖI ADMIN)
  // --------------------------------------------------------------------------

  async listStaffAccounts(): Promise<StaffAccountSummaryDto[]> {
    if (this.useLiveStore) {
      return this.liveStore!.listStaffAccounts();
    }
    const staffUsers = await this.prisma.user.findMany({
      where: {
        role: { not: PrismaRole.CUSTOMER },
      },
      include: {
        staffProfile: {
          include: {
            branch: { select: { name: true } },
          },
        },
      },
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    });

    return staffUsers.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      phone: u.phone,
      email: u.email,
      role: u.role as unknown as UserRole,
      isActive: u.isActive,
      branchId: u.staffProfile?.branchId ?? null,
      branchName: u.staffProfile?.branch.name ?? 'Toàn chuỗi Pawfect Care',
      title: u.staffProfile?.title ?? null,
      specialties: u.staffProfile?.specialties ?? [],
      ratingAvg: u.staffProfile?.ratingAvg ?? null,
      lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
      createdAt: u.createdAt.toISOString(),
    }));
  }

  async createStaffAccount(
    adminUserId: string,
    input: CreateStaffAccountInput,
  ): Promise<StaffAccountSummaryDto> {
    if (this.useLiveStore) {
      return this.liveStore!.createStaffAccount(adminUserId, input);
    }
    const branch = await this.prisma.branch.findUnique({ where: { id: input.branchId } });
    if (!branch) {
      throw new NotFoundException('Không tìm thấy chi nhánh công tác được chọn');
    }

    const existingPhone = await this.prisma.user.findUnique({ where: { phone: input.phone } });
    if (existingPhone) {
      throw new ConflictException('Số điện thoại nhân sự này đã tồn tại trên hệ thống');
    }

    if (input.email) {
      const existingEmail = await this.prisma.user.findUnique({
        where: { email: input.email.toLowerCase() },
      });
      if (existingEmail) {
        throw new ConflictException('Email nhân sự này đã tồn tại trên hệ thống');
      }
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const staffUser = await tx.user.create({
        data: {
          phone: input.phone,
          email: input.email ? input.email.toLowerCase() : null,
          passwordHash: hashPassword(input.password),
          fullName: input.fullName,
          role: input.role as unknown as PrismaRole,
          isPhoneVerified: true,
          staffProfile: {
            create: {
              branchId: input.branchId,
              title: input.title,
              specialties: input.specialties,
            },
          },
        },
        include: {
          staffProfile: {
            include: { branch: { select: { name: true } } },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: adminUserId,
          action: 'CREATE_STAFF_ACCOUNT',
          entityType: 'User',
          entityId: staffUser.id,
          metadataJson: {
            role: input.role,
            branchId: input.branchId,
            title: input.title,
          },
        },
      });

      return staffUser;
    });

    return {
      id: created.id,
      fullName: created.fullName,
      phone: created.phone,
      email: created.email,
      role: created.role as unknown as UserRole,
      isActive: created.isActive,
      branchId: created.staffProfile?.branchId ?? null,
      branchName: created.staffProfile?.branch.name ?? null,
      title: created.staffProfile?.title ?? null,
      specialties: created.staffProfile?.specialties ?? [],
      ratingAvg: created.staffProfile?.ratingAvg ?? null,
      lastLoginAt: null,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async updateStaffStatusOrBranch(
    adminUserId: string,
    staffUserId: string,
    input: UpdateStaffStatusInput,
  ): Promise<StaffAccountSummaryDto> {
    if (this.useLiveStore) {
      return this.liveStore!.updateStaffStatusOrBranch(adminUserId, staffUserId, input);
    }
    if (adminUserId === staffUserId && input.isActive === false) {
      throw new BadRequestException('Bạn không thể tự khóa tài khoản Chủ chuỗi của chính mình');
    }

    const existing = await this.prisma.user.findUnique({
      where: { id: staffUserId },
      include: { staffProfile: true },
    });
    if (!existing || existing.role === PrismaRole.CUSTOMER) {
      throw new NotFoundException('Không tìm thấy hồ sơ tài khoản nhân sự');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (existing.staffProfile && (input.branchId || input.title)) {
        await tx.staffProfile.update({
          where: { id: existing.staffProfile.id },
          data: {
            ...(input.branchId ? { branchId: input.branchId } : {}),
            ...(input.title ? { title: input.title } : {}),
          },
        });
      }

      const u = await tx.user.update({
        where: { id: staffUserId },
        data: {
          ...(input.isActive !== undefined
            ? {
                isActive: input.isActive,
                ...(input.isActive === false ? { refreshTokenHash: null } : {}),
              }
            : {}),
          ...(input.role ? { role: input.role as unknown as PrismaRole } : {}),
        },
        include: {
          staffProfile: {
            include: { branch: { select: { name: true } } },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: adminUserId,
          action: 'UPDATE_STAFF_RBAC_STATUS',
          entityType: 'User',
          entityId: staffUserId,
          metadataJson: {
            isActive: input.isActive ?? null,
            branchId: input.branchId ?? null,
            role: input.role ?? null,
            title: input.title ?? null,
          },
        },
      });

      return u;
    });

    return {
      id: updated.id,
      fullName: updated.fullName,
      phone: updated.phone,
      email: updated.email,
      role: updated.role as unknown as UserRole,
      isActive: updated.isActive,
      branchId: updated.staffProfile?.branchId ?? null,
      branchName: updated.staffProfile?.branch.name ?? 'Toàn chuỗi Pawfect Care',
      title: updated.staffProfile?.title ?? null,
      specialties: updated.staffProfile?.specialties ?? [],
      ratingAvg: updated.staffProfile?.ratingAvg ?? null,
      lastLoginAt: updated.lastLoginAt?.toISOString() ?? null,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  // --------------------------------------------------------------------------
  // TOKEN ISSUANCE & DTO MAPPING
  // --------------------------------------------------------------------------

  private async issueTokensForUser(user: {
    id: string;
    phone: string;
    isPhoneVerified: boolean;
    email: string | null;
    googleId: string | null;
    fullName: string;
    avatarUrl: string | null;
    defaultBranchId: string | null;
    role: PrismaRole;
    membershipTier: string;
    pawCoins: number;
    staffProfile?: {
      branchId: string;
      title: string;
      branch?: { name: string } | null;
    } | null;
  }): Promise<AuthTokensResponseDto> {
    const role = user.role as unknown as UserRole;
    const branchId = user.staffProfile?.branchId ?? null;
    const accessToken = this.jwtTokens.signAccessToken({
      id: user.id,
      phone: user.phone,
      role,
      branchId,
    });
    const refreshToken = this.jwtTokens.signRefreshToken({
      id: user.id,
      phone: user.phone,
      role,
      branchId,
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        refreshTokenHash: sha256Hex(refreshToken),
        lastLoginAt: new Date(),
      },
    });

    return {
      accessToken,
      refreshToken,
      user: this.mapUserDto(user),
    };
  }

  private mapUserDto(user: {
    id: string;
    phone: string;
    isPhoneVerified: boolean;
    email: string | null;
    googleId: string | null;
    fullName: string;
    avatarUrl: string | null;
    defaultBranchId: string | null;
    role: PrismaRole;
    membershipTier: string;
    pawCoins: number;
    staffProfile?: {
      branchId: string;
      title: string;
      branch?: { name: string } | null;
    } | null;
  }): AuthUserProfileDto {
    return {
      id: user.id,
      phone: user.phone,
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      role: user.role as unknown as UserRole,
      membershipTier: user.membershipTier as unknown as MembershipTier,
      pawCoins: user.pawCoins,
      branchId: user.staffProfile?.branchId ?? null,
      branchName: user.staffProfile?.branch?.name ?? null,
      staffTitle: user.staffProfile?.title ?? null,
      googleLinked: Boolean(user.googleId),
      needsPhoneOnboarding: !user.isPhoneVerified || user.phone.startsWith('G-'),
      defaultBranchId: user.defaultBranchId,
    };
  }
}
