import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  AuthTokensResponseDto,
  AuthUserProfileDto,
  LoginInput,
  MembershipTier,
  RegisterCustomerInput,
  UserRole,
} from '@pawfect/shared';
import { UserRole as PrismaRole } from '@prisma/client';
import { JwtTokenService } from '../../common/auth/jwt-token.service';
import { hashPassword, sha256Hex, verifyPassword } from '../../common/auth/password.util';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtTokens: JwtTokenService,
  ) {}

  async registerCustomer(input: RegisterCustomerInput): Promise<AuthTokensResponseDto> {
    const existingPhone = await this.prisma.user.findUnique({ where: { phone: input.phone } });
    if (existingPhone) {
      throw new ConflictException('Số điện thoại này đã được đăng ký tài khoản');
    }

    if (input.email) {
      const existingEmail = await this.prisma.user.findUnique({ where: { email: input.email } });
      if (existingEmail) {
        throw new ConflictException('Địa chỉ Email này đã được sử dụng');
      }
    }

    const user = await this.prisma.user.create({
      data: {
        phone: input.phone,
        email: input.email || null,
        passwordHash: hashPassword(input.password),
        fullName: input.fullName,
        role: PrismaRole.CUSTOMER,
      },
      include: { staffProfile: true },
    });

    return this.issueTokensForUser(user);
  }

  async login(input: LoginInput): Promise<AuthTokensResponseDto> {
    const identifier = input.identifier.trim();
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ phone: identifier }, { email: identifier.toLowerCase() }],
      },
      include: { staffProfile: true },
    });

    if (!user || !user.isActive || !verifyPassword(input.password, user.passwordHash)) {
      throw new UnauthorizedException('Số điện thoại/Email hoặc mật khẩu không chính xác');
    }

    return this.issueTokensForUser(user);
  }

  async refreshTokens(refreshToken: string): Promise<AuthTokensResponseDto> {
    const claims = this.jwtTokens.verifyRefreshToken(refreshToken);
    const user = await this.prisma.user.findUnique({
      where: { id: claims.sub },
      include: { staffProfile: true },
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
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });
    return { message: 'Đăng xuất thành công' };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ message: string }> {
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
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { staffProfile: true },
    });

    if (!user) {
      throw new UnauthorizedException('Không tìm thấy thông tin tài khoản');
    }

    return this.mapUserDto(user);
  }

  private async issueTokensForUser(user: {
    id: string;
    phone: string;
    email: string | null;
    fullName: string;
    avatarUrl: string | null;
    role: PrismaRole;
    membershipTier: string;
    pawCoins: number;
    staffProfile?: { branchId: string; title: string } | null;
  }): Promise<AuthTokensResponseDto> {
    const role = user.role as unknown as UserRole;
    const accessToken = this.jwtTokens.signAccessToken({ id: user.id, phone: user.phone, role });
    const refreshToken = this.jwtTokens.signRefreshToken({ id: user.id, phone: user.phone, role });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: sha256Hex(refreshToken) },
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
    email: string | null;
    fullName: string;
    avatarUrl: string | null;
    role: PrismaRole;
    membershipTier: string;
    pawCoins: number;
    staffProfile?: { branchId: string; title: string } | null;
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
      staffTitle: user.staffProfile?.title ?? null,
    };
  }
}
