import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AllergyCategory,
  AllergySeverity,
  AppointmentStatus,
  AuthProvider,
  AuthTokensResponseDto,
  AuthUserProfileDto,
  BoardingSessionCardDto,
  BranchSummaryDto,
  buildVietQrTransferPayload,
  CoatLength,
  CoOwnerRole,
  CreateStaffAccountInput,
  CustomerAddressDto,
  CustomerFullProfileDto,
  evaluateMembershipTierByCoins,
  GoogleSignInInput,
  isLiveNotificationVisibleToViewer,
  LiveCenterSnapshotDto,
  LiveNotificationDto,
  LoginInput,
  maskCustomerPhoneForRole,
  MedicalRecordCardDto,
  MembershipTier,
  MULTI_BRANCH_STAFF_HINT,
  OrderCardDto,
  OrderFulfillmentType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PetCardDto,
  PetGender,
  PetSpecies,
  PreCheckFlag,
  RealtimeEventType,
  RegisterCustomerInput,
  SosAlertCardDto,
  SosAlertStatus,
  SPA_STAGE_TIMELINE,
  SpaAppointmentCardDto,
  SpaStage,
  StaffAccountSummaryDto,
  UpdateCustomerProfileInput,
  UpdateStaffStatusInput,
  UpsertBranchInput,
  UpsertCustomerAddressInput,
  UserRole,
} from '@pawfect/shared';
import { randomBytes } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { firstValueFrom, Observable, Subject, timeout } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { AuthRateLimiterService } from '../auth/auth-rate-limiter.service';
import { RequestUser } from '../auth/auth.decorators';
import { JwtTokenService } from '../auth/jwt-token.service';
import { hashPassword, sha256Hex, verifyPassword } from '../auth/password.util';

export interface LiveStoredUser {
  id: string;
  phone: string;
  isPhoneVerified: boolean;
  email: string | null;
  googleId: string | null;
  authProvider: AuthProvider;
  passwordHash: string;
  refreshTokenHash: string | null;
  fullName: string;
  avatarUrl: string | null;
  birthDate: string | null;
  role: UserRole;
  isActive: boolean;
  branchId: string | null;
  staffTitle: string | null;
  specialties: string[];
  ratingAvg: number | null;
  defaultBranchId: string | null;
  pawCoins: number;
  notifyMedication: boolean;
  notifySmartPantry: boolean;
  notifySpaRealtime: boolean;
  savedAddresses: CustomerAddressDto[];
  createdAt: string;
  lastLoginAt: string | null;
}

export interface LiveStoredNotification {
  id: string;
  eventType: RealtimeEventType;
  title: string;
  body: string;
  rawCategory: string;
  branchId: string | null;
  branchName: string | null;
  targetUserIds: string[];
  targetRoles: UserRole[];
  actorName: string;
  actorRole: UserRole;
  deepLinkWeb: string | null;
  deepLinkMobile: string | null;
  readByUserIds: string[];
  createdAt: string;
}

export interface LiveCenterPersistedState {
  version: number;
  branches: BranchSummaryDto[];
  users: LiveStoredUser[];
  pets: PetCardDto[];
  spaAppointments: SpaAppointmentCardDto[];
  orders: OrderCardDto[];
  sosAlerts: SosAlertCardDto[];
  medicalRecords: (MedicalRecordCardDto & { branchId: string; customerId: string })[];
  hotelSessions: (BoardingSessionCardDto & { branchId: string; customerId: string })[];
  notifications: LiveStoredNotification[];
}

@Injectable()
export class LiveCenterStoreService {
  private readonly logger = new Logger(LiveCenterStoreService.name);
  private readonly dbFilePath: string;
  private state: LiveCenterPersistedState;
  private readonly changeSubject$ = new Subject<{
    version: number;
    latestNotification?: LiveStoredNotification;
  }>();

  constructor(
    private readonly jwtTokens: JwtTokenService,
    private readonly rateLimiter: AuthRateLimiterService,
    private readonly config: ConfigService,
  ) {
    const customPath = this.config.get<string>('LIVE_CENTER_DB_PATH', '');
    if (customPath) {
      const dir = path.dirname(customPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      this.dbFilePath = customPath;
    } else {
      const dataDir = path.resolve(process.cwd(), 'data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      this.dbFilePath = path.join(dataDir, 'pawfect-live-center.json');
    }
    this.state = this.loadOrSeedInitialState();
  }

  private saveToDisk(): void {
    try {
      const tmpPath = `${this.dbFilePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(tmpPath, this.dbFilePath);
    } catch (err) {
      this.logger.warn(`Lưu live-center JSON cảnh báo: ${(err as Error).message}`);
    }
  }

  private bumpVersionAndBroadcast(notif?: Omit<LiveStoredNotification, 'id' | 'readByUserIds' | 'createdAt'>): LiveStoredNotification | undefined {
    this.state.version += 1;
    let createdNotif: LiveStoredNotification | undefined;
    if (notif) {
      createdNotif = {
        ...notif,
        id: `live-ntf-${this.state.version}-${Date.now()}`,
        readByUserIds: [],
        createdAt: new Date().toISOString(),
      };
      this.state.notifications.unshift(createdNotif);
      if (this.state.notifications.length > 160) {
        this.state.notifications = this.state.notifications.slice(0, 160);
      }
    }
    this.saveToDisk();
    this.changeSubject$.next({
      version: this.state.version,
      latestNotification: createdNotif,
    });
    return createdNotif;
  }

  public getStateRef(): LiveCenterPersistedState {
    return this.state;
  }

  public broadcastExternalChange(
    notif?: Omit<LiveStoredNotification, 'id' | 'readByUserIds' | 'createdAt'>,
  ): LiveStoredNotification | undefined {
    return this.bumpVersionAndBroadcast(notif);
  }

  public getRealtimeStreamForViewer(viewer: RequestUser): Observable<{ data: string }> {
    return this.changeSubject$.asObservable().pipe(
      filter((evt) => {
        if (!evt.latestNotification) return true;
        return isLiveNotificationVisibleToViewer({
          notif: evt.latestNotification,
          viewerUserId: viewer.userId,
          viewerRole: viewer.role,
          viewerBranchId: viewer.branchId ?? null,
        });
      }),
      map((evt) => ({
        data: JSON.stringify({
          version: evt.version,
          notification: evt.latestNotification
            ? this.toViewerNotificationDto(evt.latestNotification, viewer.userId)
            : null,
        }),
      })),
    );
  }

  public async waitForVersionChange(
    sinceVersion: number,
    viewer: RequestUser,
    adminBranchFilter?: string,
  ): Promise<LiveCenterSnapshotDto> {
    if (this.state.version > sinceVersion) {
      return this.getSnapshotForViewer(viewer, adminBranchFilter);
    }
    try {
      await firstValueFrom(
        this.changeSubject$.pipe(
          filter((evt) => evt.version > sinceVersion),
          timeout({ first: 14_000 }),
        ),
      );
    } catch {
      // Timeout 14s -> trả snapshot hiện tại giữ kết nối sạch
    }
    return this.getSnapshotForViewer(viewer, adminBranchFilter);
  }

  // ==========================================================================
  // STRICT BRANCH & RBAC ENFORCEMENT HELPERS
  // ==========================================================================

  public assertBranchAccess(viewer: RequestUser, targetBranchId: string): void {
    if (viewer.role === UserRole.ADMIN || viewer.role === UserRole.CUSTOMER) {
      return;
    }
    if (!viewer.branchId || viewer.branchId !== targetBranchId) {
      const targetBranch = this.findBranch(targetBranchId);
      const viewerBranch = viewer.branchId ? this.findBranch(viewer.branchId) : null;
      throw new ForbiddenException(
        `Chặn truy cập liên cơ sở: Tài khoản ${viewer.role} thuộc "${
          viewerBranch?.name || viewer.branchId
        }" không được phép thao tác dữ liệu của "${targetBranch?.name || targetBranchId}"!`,
      );
    }
  }

  public resolveEffectiveBranchId(viewer: RequestUser, requestedBranchId?: string | null): string | null {
    if (viewer.role === UserRole.ADMIN) {
      return requestedBranchId && requestedBranchId !== 'ALL' ? requestedBranchId : null;
    }
    if (viewer.role === UserRole.CUSTOMER) {
      return requestedBranchId || null;
    }
    // RECEPTIONIST / GROOMER / VET: Luôn khóa cứng vào đúng cơ sở được phân công!
    return viewer.branchId ?? null;
  }

  public findBranch(branchId: string): BranchSummaryDto {
    return (
      this.state.branches.find((b) => b.id === branchId) ||
      this.state.branches[0]
    );
  }

  // ==========================================================================
  // REAL AUTHENTICATION, REGISTRATION, GOOGLE OAUTH & STAFF RBAC
  // ==========================================================================

  public async registerCustomer(input: RegisterCustomerInput): Promise<AuthTokensResponseDto> {
    const cleanPhone = input.phone.trim();
    const cleanEmail = input.email ? input.email.trim().toLowerCase() : null;

    if (this.state.users.some((u) => u.phone === cleanPhone)) {
      throw new ConflictException('Số điện thoại này đã được đăng ký tài khoản trên hệ thống');
    }
    if (cleanEmail && this.state.users.some((u) => u.email?.toLowerCase() === cleanEmail)) {
      throw new ConflictException('Địa chỉ Email này đã được sử dụng');
    }

    const newUser: LiveStoredUser = {
      id: `cust-${Date.now()}`,
      phone: cleanPhone,
      isPhoneVerified: true,
      email: cleanEmail,
      googleId: null,
      authProvider: AuthProvider.LOCAL,
      passwordHash: hashPassword(input.password),
      refreshTokenHash: null,
      fullName: input.fullName.trim(),
      avatarUrl: null,
      birthDate: null,
      role: UserRole.CUSTOMER,
      isActive: true,
      branchId: null,
      staffTitle: null,
      specialties: [],
      ratingAvg: null,
      defaultBranchId: 'br-q1',
      pawCoins: 50,
      notifyMedication: true,
      notifySmartPantry: true,
      notifySpaRealtime: true,
      savedAddresses: [],
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };

    // Tự động khởi tạo 1 hồ sơ thú cưng mẫu ban đầu cho khách mới dễ trải nghiệm hoặc khách tự thêm bé mới
    const welcomePet: PetCardDto = {
      id: `pet-welcome-${Date.now()}`,
      ownerId: newUser.id,
      ownerName: newUser.fullName,
      ownerPhone: newUser.phone,
      name: 'Mochi Nhỏ',
      species: PetSpecies.DOG,
      breed: 'Toy Poodle',
      gender: PetGender.FEMALE,
      birthDate: '2025-02-14T00:00:00.000Z',
      weightKg: 3.5,
      coatLength: CoatLength.LONG,
      isNeutered: false,
      avatarUrl: null,
      equippedFrameCode: 'PINK_RIBBON_SPA',
      personalityTags: ['Đáng yêu', 'Quấn chủ'],
      qrTagCode: `PAWTAG-${Math.floor(10000 + Math.random() * 89999)}`,
      emergencyContactNote: `Xin gọi chủ nuôi ${newUser.fullName} (${newUser.phone})`,
      weightLogs: [
        {
          id: `wl-${Date.now()}`,
          weightKg: 3.5,
          recordedAt: new Date().toISOString(),
          note: 'Cân nặng khởi tạo hồ sơ',
        },
      ],
      allergies: [],
      coOwners: [],
      unlockedBadges: [{ code: 'PINK_RIBBON_SPA', name: 'Thành Viên Mới Đáng Yêu', iconEmoji: '🎀' }],
      preferredStyleSummary: 'Teddy Bear Mặt Tròn Hàn Quốc',
      internalNotes: [],
    };

    this.state.users.push(newUser);
    this.state.pets.unshift(welcomePet);

    // Bắn thông báo chào mừng cho chính khách mới VÀ báo Realtime cho Admin + Lễ tân Quận 1
    this.bumpVersionAndBroadcast({
      eventType: 'ACCOUNT_REGISTERED',
      title: `Khách hàng mới đăng ký: ${newUser.fullName} (${newUser.phone})`,
      body: `Hệ thống đã tạo hồ sơ khách hàng mới và tặng +50 Paw Coins chào mừng.`,
      rawCategory: 'BIRTHDAY_PROMO',
      branchId: 'br-q1',
      branchName: this.findBranch('br-q1').name,
      targetUserIds: [newUser.id],
      targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST],
      actorName: newUser.fullName,
      actorRole: UserRole.CUSTOMER,
      deepLinkWeb: '/pets',
      deepLinkMobile: '/(tabs)/profile',
    });

    return this.issueTokens(newUser);
  }

  public async login(input: LoginInput, clientIp = 'unknown'): Promise<AuthTokensResponseDto> {
    const identifier = input.identifier.trim();
    const rateKey = `${clientIp}:${identifier.toLowerCase()}`;
    this.rateLimiter.assertNotLocked(rateKey);

    const user = this.state.users.find(
      (u) =>
        u.phone === identifier ||
        (u.email && u.email.toLowerCase() === identifier.toLowerCase()),
    );

    if (!user || !verifyPassword(input.password, user.passwordHash)) {
      this.rateLimiter.recordFailure(rateKey);
      throw new UnauthorizedException('Số điện thoại/Email hoặc mật khẩu không chính xác');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Tài khoản này đã bị khóa bởi Quản trị viên Chủ chuỗi');
    }

    this.rateLimiter.reset(rateKey);
    user.lastLoginAt = new Date().toISOString();
    this.saveToDisk();
    return this.issueTokens(user);
  }

  public async signInWithGoogle(input: GoogleSignInInput): Promise<AuthTokensResponseDto> {
    const identity = await this.verifyGoogleIdentity(input);

    let user = this.state.users.find(
      (u) =>
        u.googleId === identity.googleId ||
        (u.email && u.email.toLowerCase() === identity.email.toLowerCase()),
    );

    if (user) {
      if (!user.isActive) {
        throw new ForbiddenException('Tài khoản này đã bị tạm khóa bởi quản trị viên');
      }
      user.googleId = user.googleId ?? identity.googleId;
      user.avatarUrl = user.avatarUrl ?? identity.avatarUrl;
      user.lastLoginAt = new Date().toISOString();
      this.saveToDisk();
      return this.issueTokens(user);
    }

    const placeholderPhone = `G-${randomBytes(3).toString('hex').toUpperCase()}`;
    const newGoogleUser: LiveStoredUser = {
      id: `cust-g-${Date.now()}`,
      phone: placeholderPhone,
      isPhoneVerified: false,
      email: identity.email.toLowerCase(),
      googleId: identity.googleId,
      authProvider: AuthProvider.GOOGLE,
      passwordHash: hashPassword(randomBytes(20).toString('hex')),
      refreshTokenHash: null,
      fullName: identity.fullName,
      avatarUrl: identity.avatarUrl,
      birthDate: null,
      role: UserRole.CUSTOMER,
      isActive: true,
      branchId: null,
      staffTitle: null,
      specialties: [],
      ratingAvg: null,
      defaultBranchId: 'br-q1',
      pawCoins: 50,
      notifyMedication: true,
      notifySmartPantry: true,
      notifySpaRealtime: true,
      savedAddresses: [],
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };

    const googleWelcomePet: PetCardDto = {
      id: `pet-g-${Date.now()}`,
      ownerId: newGoogleUser.id,
      ownerName: newGoogleUser.fullName,
      ownerPhone: newGoogleUser.phone,
      name: 'Bông Gòn',
      species: PetSpecies.DOG,
      breed: 'Toy Poodle',
      gender: PetGender.FEMALE,
      birthDate: '2025-03-10T00:00:00.000Z',
      weightKg: 3.4,
      coatLength: CoatLength.LONG,
      isNeutered: false,
      avatarUrl: null,
      equippedFrameCode: 'PINK_RIBBON_SPA',
      personalityTags: ['Ngoan ngoãn', 'Mắt tròn'],
      qrTagCode: `PAWTAG-G-${Math.floor(1000 + Math.random() * 8999)}`,
      emergencyContactNote: `Liên hệ Email ${newGoogleUser.email}`,
      weightLogs: [
        {
          id: `wlg-${Date.now()}`,
          weightKg: 3.4,
          recordedAt: new Date().toISOString(),
          note: 'Khởi tạo qua Google OAuth',
        },
      ],
      allergies: [],
      coOwners: [],
      unlockedBadges: [{ code: 'PINK_RIBBON_SPA', name: 'Google Member', iconEmoji: '🎀' }],
      preferredStyleSummary: 'Teddy Bear Hàn Quốc',
      internalNotes: [],
    };

    this.state.users.push(newGoogleUser);
    this.state.pets.unshift(googleWelcomePet);

    this.bumpVersionAndBroadcast({
      eventType: 'ACCOUNT_REGISTERED',
      title: `Khách đăng nhập Google mới: ${newGoogleUser.fullName} (${newGoogleUser.email})`,
      body: `Tài khoản Google OAuth đã được liên kết & khởi tạo hồ sơ khách hàng (+50 Paw Coins).`,
      rawCategory: 'BIRTHDAY_PROMO',
      branchId: 'br-q1',
      branchName: this.findBranch('br-q1').name,
      targetUserIds: [newGoogleUser.id],
      targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST],
      actorName: newGoogleUser.fullName,
      actorRole: UserRole.CUSTOMER,
      deepLinkWeb: '/pets',
      deepLinkMobile: '/(tabs)/profile',
    });

    return this.issueTokens(newGoogleUser);
  }

  private async verifyGoogleIdentity(input: GoogleSignInInput): Promise<{
    googleId: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
  }> {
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
        name?: string;
        picture?: string;
        aud?: string;
      };
      const expectedIds = this.config
        .get<string>('GOOGLE_CLIENT_IDS', '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (expectedIds.length > 0 && (!payload.aud || !expectedIds.includes(payload.aud))) {
        throw new UnauthorizedException('Google ID Token không khớp Client ID của ứng dụng');
      }
      if (!payload.sub || !payload.email) {
        throw new UnauthorizedException('Không đọc được Email từ Google ID Token');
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
        throw new UnauthorizedException('Tài khoản Google không trả về Email hợp lệ');
      }
      return {
        googleId: profile.sub,
        email: profile.email.toLowerCase(),
        fullName: profile.name || profile.email.split('@')[0],
        avatarUrl: profile.picture ?? null,
      };
    }

    const nodeEnv = this.config.get<string>('NODE_ENV', 'development');
    if (input.devMockGoogleProfile && nodeEnv !== 'production') {
      return {
        googleId: input.devMockGoogleProfile.googleId,
        email: input.devMockGoogleProfile.email.toLowerCase(),
        fullName: input.devMockGoogleProfile.fullName,
        avatarUrl: input.devMockGoogleProfile.avatarUrl ?? null,
      };
    }

    throw new BadRequestException('Thiếu Google ID Token hoặc Access Token để xác thực');
  }

  public refreshTokens(refreshToken: string): AuthTokensResponseDto {
    const claims = this.jwtTokens.verifyRefreshToken(refreshToken);
    const user = this.state.users.find((u) => u.id === claims.sub);
    if (!user || !user.isActive || !user.refreshTokenHash) {
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
    }
    if (user.refreshTokenHash !== sha256Hex(refreshToken)) {
      throw new UnauthorizedException('Refresh token đã bị thu hồi');
    }
    return this.issueTokens(user);
  }

  public logout(userId: string): { message: string } {
    const user = this.state.users.find((u) => u.id === userId);
    if (user) {
      user.refreshTokenHash = null;
      this.saveToDisk();
    }
    return { message: 'Đăng xuất an toàn thành công' };
  }

  public changePassword(userId: string, currentPwd: string, newPwd: string): { message: string } {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user || !verifyPassword(currentPwd, user.passwordHash)) {
      throw new BadRequestException('Mật khẩu hiện tại không chính xác');
    }
    user.passwordHash = hashPassword(newPwd);
    user.refreshTokenHash = null;
    this.saveToDisk();
    return { message: 'Đổi mật khẩu thành công' };
  }

  public getMe(userId: string): AuthUserProfileDto {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Tài khoản không tồn tại hoặc đã bị khóa');
    }
    return this.mapAuthUserDto(user);
  }

  // ==========================================================================
  // CUSTOMER PROFILE & SAVED ADDRESSES
  // ==========================================================================

  public getCustomerFullProfile(userId: string): CustomerFullProfileDto {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) {
      throw new NotFoundException('Không tìm thấy hồ sơ khách hàng');
    }
    const defaultBranch = user.defaultBranchId
      ? this.state.branches.find((b) => b.id === user.defaultBranchId)
      : null;
    const tier = evaluateMembershipTierByCoins(user.pawCoins).tier;
    const ownedPetsCount = this.state.pets.filter((p) => p.ownerId === userId).length;
    const completedSpaCount = this.state.spaAppointments.filter(
      (a) => a.customerId === userId && a.status === AppointmentStatus.COMPLETED,
    ).length;
    const ordersCount = this.state.orders.filter(
      (o) => o.customerPhone === user.phone && o.status !== OrderStatus.CANCELLED,
    ).length;

    return {
      id: user.id,
      phone: user.phone,
      isPhoneVerified: user.isPhoneVerified,
      needsPhoneOnboarding: !user.isPhoneVerified || user.phone.startsWith('G-'),
      email: user.email,
      googleLinked: Boolean(user.googleId),
      authProvider: user.authProvider,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      birthDate: user.birthDate,
      defaultBranchId: user.defaultBranchId,
      defaultBranchName: defaultBranch?.name ?? null,
      role: user.role,
      membershipTier: tier,
      pawCoins: user.pawCoins,
      notifyMedication: user.notifyMedication,
      notifySmartPantry: user.notifySmartPantry,
      notifySpaRealtime: user.notifySpaRealtime,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
      savedAddresses: user.savedAddresses,
      stats: {
        ownedPetsCount,
        coOwnedPetsCount: 0,
        completedSpaAndVetCount: completedSpaCount,
        totalOrdersCount: ordersCount,
        activeComboPassesCount: 1,
      },
    };
  }

  public updateCustomerProfile(
    userId: string,
    input: UpdateCustomerProfileInput,
  ): CustomerFullProfileDto {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new NotFoundException('Không tìm thấy hồ sơ khách hàng');

    if (input.phone && this.state.users.some((u) => u.id !== userId && u.phone === input.phone)) {
      throw new ConflictException('Số điện thoại này đã thuộc về tài khoản khác');
    }
    if (
      input.email &&
      this.state.users.some(
        (u) => u.id !== userId && u.email?.toLowerCase() === input.email!.toLowerCase(),
      )
    ) {
      throw new ConflictException('Email này đã thuộc về tài khoản khác');
    }

    if (input.fullName !== undefined) user.fullName = input.fullName.trim();
    if (input.phone !== undefined) {
      user.phone = input.phone.trim();
      user.isPhoneVerified = true;
    }
    if (input.email !== undefined) {
      user.email = input.email ? input.email.trim().toLowerCase() : null;
    }
    if (input.avatarUrl !== undefined) user.avatarUrl = input.avatarUrl;
    if (input.birthDate !== undefined) user.birthDate = input.birthDate;
    if (input.defaultBranchId !== undefined) user.defaultBranchId = input.defaultBranchId;
    if (input.notifyMedication !== undefined) user.notifyMedication = input.notifyMedication;
    if (input.notifySmartPantry !== undefined) user.notifySmartPantry = input.notifySmartPantry;
    if (input.notifySpaRealtime !== undefined) user.notifySpaRealtime = input.notifySpaRealtime;

    // Đồng bộ tên & SĐT chủ nuôi trên thẻ thú cưng của khách
    for (const pet of this.state.pets) {
      if (pet.ownerId === userId) {
        pet.ownerName = user.fullName;
        pet.ownerPhone = user.phone;
      }
    }

    this.saveToDisk();
    return this.getCustomerFullProfile(userId);
  }

  public addSavedAddress(userId: string, input: UpsertCustomerAddressInput): CustomerAddressDto[] {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');

    const makeDefault = input.isDefault || user.savedAddresses.length === 0;
    if (makeDefault) {
      user.savedAddresses = user.savedAddresses.map((a) => ({ ...a, isDefault: false }));
    }
    user.savedAddresses.unshift({
      id: `addr-${Date.now()}`,
      label: input.label,
      recipientName: input.recipientName,
      recipientPhone: input.recipientPhone,
      fullAddress: input.fullAddress,
      wardDistrict: input.wardDistrict ?? null,
      city: input.city,
      note: input.note ?? null,
      isDefault: makeDefault,
    });
    this.saveToDisk();
    return user.savedAddresses;
  }

  public updateSavedAddress(
    userId: string,
    addressId: string,
    input: UpsertCustomerAddressInput,
  ): CustomerAddressDto[] {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');

    if (input.isDefault) {
      user.savedAddresses = user.savedAddresses.map((a) => ({ ...a, isDefault: false }));
    }
    user.savedAddresses = user.savedAddresses.map((a) =>
      a.id === addressId
        ? {
            ...a,
            label: input.label,
            recipientName: input.recipientName,
            recipientPhone: input.recipientPhone,
            fullAddress: input.fullAddress,
            wardDistrict: input.wardDistrict ?? null,
            city: input.city,
            note: input.note ?? null,
            isDefault: input.isDefault ? true : a.isDefault,
          }
        : a,
    );
    this.saveToDisk();
    return user.savedAddresses;
  }

  public deleteSavedAddress(userId: string, addressId: string): CustomerAddressDto[] {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    user.savedAddresses = user.savedAddresses.filter((a) => a.id !== addressId);
    if (user.savedAddresses.length > 0 && !user.savedAddresses.some((a) => a.isDefault)) {
      user.savedAddresses[0].isDefault = true;
    }
    this.saveToDisk();
    return user.savedAddresses;
  }

  // ==========================================================================
  // ADMIN STAFF PROVISIONING, BRANCH TRANSFER & LOCKING
  // ==========================================================================

  public listStaffAccounts(branchFilter?: string): StaffAccountSummaryDto[] {
    return this.state.users
      .filter((u) => u.role !== UserRole.CUSTOMER)
      .filter((u) => (!branchFilter || branchFilter === 'ALL' ? true : u.branchId === branchFilter || u.role === UserRole.ADMIN))
      .map((u) => this.mapStaffDto(u));
  }

  public createStaffAccount(
    adminUserId: string,
    input: CreateStaffAccountInput,
  ): StaffAccountSummaryDto {
    const branch = this.state.branches.find((b) => b.id === input.branchId);
    if (!branch && input.role !== UserRole.ADMIN) {
      throw new NotFoundException('Không tìm thấy chi nhánh công tác được chọn');
    }
    if (this.state.users.some((u) => u.phone === input.phone.trim())) {
      throw new ConflictException('Số điện thoại nhân sự này đã tồn tại trên hệ thống');
    }
    if (
      input.email &&
      this.state.users.some((u) => u.email?.toLowerCase() === input.email!.trim().toLowerCase())
    ) {
      throw new ConflictException('Email nhân sự này đã tồn tại trên hệ thống');
    }

    const assignedBranchId = input.role === UserRole.ADMIN ? null : input.branchId;
    const newStaff: LiveStoredUser = {
      id: `st-${Date.now()}`,
      phone: input.phone.trim(),
      isPhoneVerified: true,
      email: input.email ? input.email.trim().toLowerCase() : null,
      googleId: null,
      authProvider: AuthProvider.LOCAL,
      passwordHash: hashPassword(input.password),
      refreshTokenHash: null,
      fullName: input.fullName.trim(),
      avatarUrl: null,
      birthDate: null,
      role: input.role,
      isActive: true,
      branchId: assignedBranchId,
      staffTitle: input.title.trim(),
      specialties: input.specialties,
      ratingAvg: 5.0,
      defaultBranchId: assignedBranchId,
      pawCoins: 0,
      notifyMedication: true,
      notifySmartPantry: true,
      notifySpaRealtime: true,
      savedAddresses: [],
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    };

    this.state.users.push(newStaff);
    const admin = this.state.users.find((u) => u.id === adminUserId);

    this.bumpVersionAndBroadcast({
      eventType: 'STAFF_ACCOUNT_UPDATED',
      title: `Đã cấp tài khoản ${newStaff.role} cho ${newStaff.fullName}`,
      body: `Phạm vi công tác: ${branch?.name || 'Toàn chuỗi Pawfect Care'} • SĐT đăng nhập: ${newStaff.phone}`,
      rawCategory: 'SPA_PROGRESS',
      branchId: assignedBranchId,
      branchName: branch?.name || 'Toàn chuỗi Pawfect Care',
      targetUserIds: [newStaff.id],
      targetRoles: [UserRole.ADMIN, input.role],
      actorName: admin?.fullName || 'Chủ chuỗi',
      actorRole: UserRole.ADMIN,
      deepLinkWeb: '/staff-accounts',
      deepLinkMobile: null,
    });

    return this.mapStaffDto(newStaff);
  }

  public updateStaffStatusOrBranch(
    adminUserId: string,
    staffUserId: string,
    input: UpdateStaffStatusInput,
  ): StaffAccountSummaryDto {
    if (adminUserId === staffUserId && input.isActive === false) {
      throw new BadRequestException('Không thể tự khóa tài khoản Chủ chuỗi của chính mình');
    }
    const staff = this.state.users.find(
      (u) => u.id === staffUserId && u.role !== UserRole.CUSTOMER,
    );
    if (!staff) {
      throw new NotFoundException('Không tìm thấy hồ sơ nhân sự');
    }

    if (input.isActive !== undefined) {
      staff.isActive = input.isActive;
      if (!input.isActive) {
        staff.refreshTokenHash = null;
      }
    }
    if (input.role !== undefined) {
      staff.role = input.role;
      if (input.role === UserRole.ADMIN) {
        staff.branchId = null;
      }
    }
    if (input.branchId !== undefined && staff.role !== UserRole.ADMIN) {
      staff.branchId = input.branchId;
    }
    if (input.title !== undefined) {
      staff.staffTitle = input.title;
    }

    const branch = staff.branchId ? this.findBranch(staff.branchId) : null;
    this.bumpVersionAndBroadcast({
      eventType: 'STAFF_ACCOUNT_UPDATED',
      title: `Cập nhật phân quyền nhân sự: ${staff.fullName} (${staff.role})`,
      body: staff.isActive
        ? `Trạng thái: Đang hoạt động tại ${branch?.name || 'Toàn chuỗi'}`
        : `Tài khoản đã bị khóa & thu hồi phiên truy cập ngay lập tức.`,
      rawCategory: 'SPA_PROGRESS',
      branchId: staff.branchId,
      branchName: branch?.name || 'Toàn chuỗi',
      targetUserIds: [staff.id],
      targetRoles: [UserRole.ADMIN],
      actorName: 'Chủ chuỗi Admin',
      actorRole: UserRole.ADMIN,
      deepLinkWeb: '/staff-accounts',
      deepLinkMobile: null,
    });

    return this.mapStaffDto(staff);
  }

  public listBranches(): BranchSummaryDto[] {
    return this.state.branches.map((b) => ({
      ...b,
      staffCount: this.state.users.filter((u) => u.branchId === b.id && u.isActive).length,
    }));
  }

  public createBranch(input: UpsertBranchInput): BranchSummaryDto {
    const created: BranchSummaryDto = {
      id: `br-${Date.now()}`,
      code: input.code.toUpperCase(),
      name: input.name,
      phone: input.phone,
      email: input.email ?? null,
      address: input.address,
      city: input.city,
      openTime: input.openTime,
      closeTime: input.closeTime,
      maxBathTubs: input.maxBathTubs,
      maxGroomingTables: input.maxGroomingTables,
      maxVetRooms: input.maxVetRooms,
      maxHotelCages: input.maxHotelCages,
      isActive: input.isActive,
      staffCount: 0,
    };
    this.state.branches.push(created);
    this.bumpVersionAndBroadcast({
      eventType: 'STAFF_ACCOUNT_UPDATED',
      title: `Khai trương cơ sở mới: ${created.name} (${created.code})`,
      body: `Địa chỉ: ${created.address}, ${created.city}`,
      rawCategory: 'BIRTHDAY_PROMO',
      branchId: created.id,
      branchName: created.name,
      targetUserIds: [],
      targetRoles: [UserRole.ADMIN],
      actorName: 'Chủ chuỗi Admin',
      actorRole: UserRole.ADMIN,
      deepLinkWeb: '/branches',
      deepLinkMobile: null,
    });
    return created;
  }

  // ==========================================================================
  // BIDIRECTIONAL REALTIME OPERATIONS (CUSTOMER <-> STAFF BY BRANCH <-> ADMIN)
  // ==========================================================================

  public createPetForCustomer(
    viewer: RequestUser,
    input: { name: string; species: PetSpecies; breed: string; weightKg: number },
  ): PetCardDto {
    const owner = this.state.users.find((u) => u.id === viewer.userId);
    const pet: PetCardDto = {
      id: `pet-${Date.now()}`,
      ownerId: viewer.userId,
      ownerName: owner?.fullName || 'Khách hàng',
      ownerPhone: owner?.phone || viewer.phone,
      name: input.name.trim(),
      species: input.species,
      breed: input.breed.trim() || 'Thú cưng đáng yêu',
      gender: PetGender.UNKNOWN,
      birthDate: new Date().toISOString(),
      weightKg: input.weightKg,
      coatLength: CoatLength.MEDIUM,
      isNeutered: false,
      avatarUrl: null,
      equippedFrameCode: 'PINK_RIBBON_SPA',
      personalityTags: ['Đáng yêu', 'Ngoan ngoãn'],
      qrTagCode: `PAWTAG-${input.name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'PET'}-${Math.floor(100 + Math.random() * 900)}`,
      emergencyContactNote: `Liên hệ chủ nuôi: ${owner?.fullName || ''} (${owner?.phone || viewer.phone})`,
      weightLogs: [
        {
          id: `w-${Date.now()}`,
          weightKg: input.weightKg,
          recordedAt: new Date().toISOString(),
          note: 'Tạo thẻ Pet ID mới',
        },
      ],
      allergies: [],
      coOwners: [],
      unlockedBadges: [],
      preferredStyleSummary: null,
      internalNotes: [],
    };
    this.state.pets.unshift(pet);
    const defaultBr = this.findBranch(owner?.defaultBranchId || 'br-q1');

    this.bumpVersionAndBroadcast({
      eventType: 'PET_PROFILE_UPDATED',
      title: `Hồ sơ Pet ID mới: Bé ${pet.name} (${pet.breed} • ${pet.weightKg}kg)`,
      body: `Khách hàng ${pet.ownerName} vừa tạo thẻ căn cước QR ${pet.qrTagCode}.`,
      rawCategory: 'SPA_PROGRESS',
      branchId: defaultBr.id,
      branchName: defaultBr.name,
      targetUserIds: [viewer.userId],
      targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST],
      actorName: pet.ownerName,
      actorRole: viewer.role,
      deepLinkWeb: '/pets',
      deepLinkMobile: '/(tabs)/pets',
    });

    return this.sanitizePetForViewer(pet, viewer.role);
  }

  public addPetAllergyOrWeight(
    viewer: RequestUser,
    petId: string,
    patch: { weightKg?: number; allergenName?: string; warningTag?: string; internalNote?: string },
  ): PetCardDto {
    const pet = this.state.pets.find((p) => p.id === petId);
    if (!pet) throw new NotFoundException('Không tìm thấy hồ sơ thú cưng');
    const actor = this.state.users.find((u) => u.id === viewer.userId);

    if (patch.weightKg && patch.weightKg > 0) {
      pet.weightKg = patch.weightKg;
      pet.weightLogs.push({
        id: `w-${Date.now()}`,
        weightKg: patch.weightKg,
        recordedAt: new Date().toISOString(),
        note: 'Cập nhật cân nặng mới',
      });
    }

    if (patch.allergenName?.trim()) {
      pet.allergies.unshift({
        id: `al-${Date.now()}`,
        category: AllergyCategory.FOOD,
        allergenName: patch.allergenName.trim(),
        severity: AllergySeverity.SEVERE,
        reactionNote: 'Cập nhật trực tiếp từ hồ sơ Pet ID',
      });
    }

    if (patch.warningTag && patch.internalNote && viewer.role !== UserRole.CUSTOMER) {
      pet.internalNotes = [
        {
          id: `in-${Date.now()}`,
          warningTag: patch.warningTag,
          content: patch.internalNote,
          isPinned: true,
          authorName: actor?.fullName || viewer.role,
          createdAt: new Date().toISOString(),
        },
        ...(pet.internalNotes || []),
      ];
    }

    this.bumpVersionAndBroadcast({
      eventType: 'PET_PROFILE_UPDATED',
      title: patch.allergenName
        ? `Cảnh báo dị ứng mới cho bé ${pet.name}: ${patch.allergenName}`
        : `Cập nhật hồ sơ sức khỏe bé ${pet.name}`,
      body: patch.warningTag
        ? `Ghi chú nội bộ: [${patch.warningTag}] ${patch.internalNote}`
        : `Hồ sơ bé ${pet.name} đã được đồng bộ toàn hệ thống.`,
      rawCategory: 'MEDICATION',
      branchId: viewer.branchId || actor?.defaultBranchId || 'br-q1',
      branchName: this.findBranch(viewer.branchId || actor?.defaultBranchId || 'br-q1').name,
      targetUserIds: viewer.role === UserRole.CUSTOMER ? [viewer.userId] : [],
      targetRoles: [UserRole.ADMIN, UserRole.VET, UserRole.GROOMER, UserRole.RECEPTIONIST],
      actorName: actor?.fullName || 'Hệ thống',
      actorRole: viewer.role,
      deepLinkWeb: '/pets',
      deepLinkMobile: '/(tabs)/pets',
    });

    return this.sanitizePetForViewer(pet, viewer.role);
  }

  public bookSpaAppointment(
    viewer: RequestUser,
    input: {
      petId: string;
      branchId: string;
      serviceId: string;
      serviceName: string;
      groomingStyleName: string | null;
      slotTimeLabel: string;
      estimatedDurationMin: number;
      originalPriceVnd: number;
      happyHourDiscountVnd: number;
      finalPriceVnd: number;
      groomerName: string;
      payWithComboStamp?: boolean;
    },
  ): SpaAppointmentCardDto {
    const branch = this.findBranch(input.branchId);
    const customer = this.state.users.find((u) => u.id === viewer.userId);
    const pet =
      this.state.pets.find((p) => p.id === input.petId) ||
      this.state.pets.find((p) => p.ownerId === viewer.userId) ||
      this.state.pets[0];

    const todayStr = new Date().toISOString().slice(0, 10);
    const scheduledIso = new Date(`${todayStr}T${input.slotTimeLabel}:00`).toISOString();
    const endIso = new Date(
      new Date(scheduledIso).getTime() + input.estimatedDurationMin * 60_000,
    ).toISOString();

    // Tìm Groomer thuộc đúng cơ sở đó
    const branchGroomer = this.state.users.find(
      (u) => u.role === UserRole.GROOMER && u.branchId === branch.id && u.isActive,
    );

    const appt: SpaAppointmentCardDto = {
      id: `appt-${Date.now()}`,
      bookingCode: `SPA-${branch.code.replace('PAW-', '')}-${Math.floor(1000 + Math.random() * 9000)}`,
      branchId: branch.id,
      branchName: branch.name,
      customerId: viewer.userId,
      customerName: customer?.fullName || pet.ownerName,
      customerPhone: customer?.phone || pet.ownerPhone,
      petId: pet.id,
      petName: pet.name,
      petSpecies: pet.species,
      petBreed: pet.breed,
      petWeightKg: pet.weightKg,
      petCoatLength: pet.coatLength,
      serviceId: input.serviceId,
      serviceName: input.serviceName,
      serviceEmoji: '✂️',
      assignedStaffUserId: branchGroomer?.id || null,
      assignedStaffName: branchGroomer?.fullName || input.groomerName,
      groomingStyleName: input.groomingStyleName,
      scheduledAt: scheduledIso,
      estimatedEndAt: endIso,
      estimatedDurationMin: input.estimatedDurationMin,
      status: AppointmentStatus.CONFIRMED,
      currentSpaStage: SpaStage.CHECKED_IN,
      originalPriceVnd: input.originalPriceVnd,
      happyHourDiscountVnd: input.happyHourDiscountVnd,
      finalPriceVnd: input.finalPriceVnd,
      customerNote: input.payWithComboStamp ? 'Thanh toán bằng 1 dấu Sổ Tắm Gia Đình' : null,
      beforeImageUrl: 'before-coat',
      afterImageUrl: null,
      preCheck: null,
      trackingSteps: [],
      spaReportCard: null,
      savedFormula: null,
      petInternalNotes: pet.internalNotes || [],
    };

    this.state.spaAppointments.unshift(appt);
    const familyIds = this.resolvePetFamilyUserIds(pet, viewer.userId);

    this.bumpVersionAndBroadcast({
      eventType: 'SPA_APPOINTMENT_CREATED',
      title: `[${branch.code}] Lịch Spa mới ${appt.bookingCode} • Bé ${pet.name} (${input.slotTimeLabel})`,
      body: `Khách ${appt.customerName} đặt "${appt.serviceName}" tại ${branch.name} (${appt.finalPriceVnd.toLocaleString('vi-VN')}đ).`,
      rawCategory: 'SPA_PROGRESS',
      branchId: branch.id,
      branchName: branch.name,
      targetUserIds: familyIds,
      targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.GROOMER],
      actorName: appt.customerName,
      actorRole: viewer.role,
      deepLinkWeb: '/calendar',
      deepLinkMobile: '/(tabs)/spa-tracker',
    });

    return appt;
  }

  public advanceSpaStageOrPreCheck(
    viewer: RequestUser,
    appointmentId: string,
    payload: {
      stage?: SpaStage;
      scheduledAt?: string;
      preCheckFlags?: PreCheckFlag[];
      preCheckNote?: string;
      referToVet?: boolean;
      customerConfirmedPreCheck?: boolean;
      reportCard?: {
        bathCooperationStars: number;
        dryerBraveryStars: number;
        scentUsed: string;
        groomerSweetNote: string;
        backBladeMm?: string;
        faceTailNote?: string;
      };
    },
  ): SpaAppointmentCardDto {
    const appt = this.state.spaAppointments.find((a) => a.id === appointmentId);
    if (!appt) throw new NotFoundException('Không tìm thấy lịch hẹn Spa');

    this.assertBranchAccess(viewer, appt.branchId);
    const actor = this.state.users.find((u) => u.id === viewer.userId);
    const pet = this.state.pets.find((p) => p.id === appt.petId);
    const familyIds = this.resolvePetFamilyUserIds(pet, appt.customerId);

    if (payload.scheduledAt) {
      appt.scheduledAt = payload.scheduledAt;
      appt.estimatedEndAt = new Date(
        new Date(payload.scheduledAt).getTime() + appt.estimatedDurationMin * 60_000,
      ).toISOString();
      this.bumpVersionAndBroadcast({
        eventType: 'SPA_STAGE_UPDATED',
        title: `Lịch Spa ${appt.bookingCode} của bé ${appt.petName} vừa đổi khung giờ`,
        body: `Lễ tân ${appt.branchName} đã cập nhật giờ hẹn mới cho bé ${appt.petName}.`,
        rawCategory: 'SPA_PROGRESS',
        branchId: appt.branchId,
        branchName: appt.branchName,
        targetUserIds: familyIds,
        targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.GROOMER],
        actorName: actor?.fullName || 'Lễ tân',
        actorRole: viewer.role,
        deepLinkWeb: '/calendar',
        deepLinkMobile: '/(tabs)/spa-tracker',
      });
      return this.sanitizeSpaForViewer(appt, viewer.role);
    }

    if (payload.customerConfirmedPreCheck && appt.preCheck) {
      appt.preCheck.customerConfirmedAt = new Date().toISOString();
      this.bumpVersionAndBroadcast({
        eventType: 'SPA_PRECHECK_UPDATED',
        title: `Khách hàng đã xác nhận Biên bản 30s của bé ${appt.petName}`,
        body: `${actor?.fullName || appt.customerName} đã đồng ý tình trạng da/lông trước tắm (${appt.bookingCode}).`,
        rawCategory: 'SPA_PROGRESS',
        branchId: appt.branchId,
        branchName: appt.branchName,
        targetUserIds: familyIds,
        targetRoles: [UserRole.ADMIN, UserRole.GROOMER, UserRole.RECEPTIONIST],
        actorName: actor?.fullName || appt.customerName,
        actorRole: viewer.role,
        deepLinkWeb: '/spa-board',
        deepLinkMobile: '/(tabs)/spa-tracker',
      });
      return this.sanitizeSpaForViewer(appt, viewer.role);
    }

    if (payload.preCheckFlags) {
      appt.status = AppointmentStatus.CHECKED_IN;
      appt.currentSpaStage = SpaStage.CHECKED_IN;
      appt.preCheck = {
        id: `pc-${Date.now()}`,
        flags: payload.preCheckFlags,
        photoUrls: [],
        staffNote: payload.preCheckNote || 'Đã kiểm tra da lông 30s trước khi tắm',
        referToVet: Boolean(payload.referToVet),
        customerConfirmedAt: null,
        createdAt: new Date().toISOString(),
      };

      const targetRoles: UserRole[] = payload.referToVet
        ? [UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.VET]
        : [UserRole.ADMIN, UserRole.RECEPTIONIST];

      this.bumpVersionAndBroadcast({
        eventType: 'SPA_PRECHECK_UPDATED',
        title: payload.referToVet
          ? `Chuyển khám Thú Y từ Phòng Spa: Bé ${appt.petName} (${appt.branchName})`
          : `Biên bản kiểm tra da lông 30s của bé ${appt.petName}`,
        body: `${actor?.fullName || 'Groomer'}: "${appt.preCheck.staffNote}". Mời Ba Mẹ xác nhận 1 chạm trên App!`,
        rawCategory: 'SPA_PROGRESS',
        branchId: appt.branchId,
        branchName: appt.branchName,
        targetUserIds: familyIds,
        targetRoles,
        actorName: actor?.fullName || 'Groomer',
        actorRole: viewer.role,
        deepLinkWeb: payload.referToVet ? '/vet-clinic' : '/spa-board',
        deepLinkMobile: '/(tabs)/spa-tracker',
      });
      return this.sanitizeSpaForViewer(appt, viewer.role);
    }

    if (payload.reportCard) {
      appt.currentSpaStage = SpaStage.READY_SPARKLE;
      appt.status = AppointmentStatus.COMPLETED;
      appt.afterImageUrl = 'after-groomed';
      appt.savedFormula = {
        preferredStyleName: appt.groomingStyleName,
        backBladeMm: payload.reportCard.backBladeMm || 'Lưỡi 6mm chừa độ phồng',
        bellyBladeMm: '3mm gọn sạch',
        legsScissorNote: 'Cắt kéo tay Hàn Quốc',
        faceTailNote: payload.reportCard.faceTailNote || 'Bo mặt tròn má phính',
        preferredScent: payload.reportCard.scentUsed,
        updatedByStaffName: actor?.fullName || 'Master Groomer',
      };
      appt.spaReportCard = {
        id: `rc-${Date.now()}`,
        bathCooperationStars: payload.reportCard.bathCooperationStars,
        dryerBraveryStars: payload.reportCard.dryerBraveryStars,
        scentUsed: payload.reportCard.scentUsed,
        groomerSweetNote: payload.reportCard.groomerSweetNote,
        roseStampUnlocked: true,
        sharedAt: null,
        createdAt: new Date().toISOString(),
      };
      if (pet) {
        pet.preferredStyleSummary = `${appt.savedFormula.backBladeMm} • ${appt.savedFormula.faceTailNote} • ${appt.savedFormula.preferredScent}`;
      }

      // Thưởng Paw Coins cho khách khi hoàn tất buổi Spa
      const customer = this.state.users.find((u) => u.id === appt.customerId);
      const earnedCoins = Math.max(10, Math.floor(appt.finalPriceVnd / 10_000));
      if (customer) {
        customer.pawCoins += earnedCoins;
      }

      this.bumpVersionAndBroadcast({
        eventType: 'SPA_REPORT_CARD_ISSUED',
        title: `Bé ${appt.petName} đã tắm xong thơm phức & nhận Phiếu Bé Ngoan!`,
        body: `Hương ${payload.reportCard.scentUsed} • Lời khen: "${payload.reportCard.groomerSweetNote}" (+${earnedCoins} Paw Coins). Mời Ba Mẹ ghé ${appt.branchName} đón bé!`,
        rawCategory: 'SPA_PROGRESS',
        branchId: appt.branchId,
        branchName: appt.branchName,
        targetUserIds: familyIds,
        targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST],
        actorName: actor?.fullName || 'Master Groomer',
        actorRole: viewer.role,
        deepLinkWeb: '/calendar',
        deepLinkMobile: '/(tabs)/spa-tracker',
      });
      return this.sanitizeSpaForViewer(appt, viewer.role);
    }

    if (payload.stage) {
      const stageMeta =
        SPA_STAGE_TIMELINE.find((s) => s.stage === payload.stage) || SPA_STAGE_TIMELINE[0];
      appt.currentSpaStage = payload.stage;
      appt.status =
        payload.stage === SpaStage.READY_SPARKLE
          ? AppointmentStatus.READY_FOR_PICKUP
          : payload.stage === SpaStage.CHECKED_IN
            ? AppointmentStatus.CHECKED_IN
            : AppointmentStatus.IN_PROGRESS;

      this.bumpVersionAndBroadcast({
        eventType: 'SPA_STAGE_UPDATED',
        title: `Live Spa Bước ${stageMeta.stepIndex}/5 • Bé ${appt.petName}: ${stageMeta.titleVi}`,
        body: `${stageMeta.cuteSubtitleVi} (Tại ${appt.branchName})`,
        rawCategory: 'SPA_PROGRESS',
        branchId: appt.branchId,
        branchName: appt.branchName,
        targetUserIds: familyIds,
        targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.GROOMER],
        actorName: actor?.fullName || 'Phòng Spa',
        actorRole: viewer.role,
        deepLinkWeb: '/spa-board',
        deepLinkMobile: '/(tabs)/spa-tracker',
      });
    }

    return this.sanitizeSpaForViewer(appt, viewer.role);
  }

  public createShopOrPosOrder(
    viewer: RequestUser,
    input: {
      branchId?: string;
      forPetId?: string;
      forPetName?: string;
      fulfillmentType: OrderFulfillmentType;
      items: { productId: string; productName: string; quantity: number; unitPriceVnd: number }[];
      discountVnd: number;
      shippingFeeVnd: number;
    },
  ): OrderCardDto {
    const actor = this.state.users.find((u) => u.id === viewer.userId);
    const resolvedBranchId =
      viewer.role !== UserRole.CUSTOMER && viewer.branchId
        ? viewer.branchId
        : input.branchId || actor?.defaultBranchId || 'br-q1';

    this.assertBranchAccess(viewer, resolvedBranchId);
    const branch = this.findBranch(resolvedBranchId);

    const subtotalVnd = input.items.reduce(
      (sum, item) => sum + item.unitPriceVnd * item.quantity,
      0,
    );
    const totalVnd = Math.max(0, subtotalVnd - input.discountVnd + input.shippingFeeVnd);
    const orderCode = `${
      input.fulfillmentType === OrderFulfillmentType.IN_STORE_POS ? 'POS' : 'SHP'
    }-${branch.code.replace('PAW-', '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const qr = buildVietQrTransferPayload({ amountVnd: totalVnd, orderCode });
    const isPosDone = input.fulfillmentType === OrderFulfillmentType.IN_STORE_POS;

    const order: OrderCardDto = {
      id: `ord-${Date.now()}`,
      orderCode,
      branchId: branch.id,
      branchName: branch.name,
      customerName:
        viewer.role === UserRole.CUSTOMER
          ? actor?.fullName || 'Khách hàng App'
          : 'Khách mua trực tiếp tại quầy POS',
      customerPhone: actor?.phone || viewer.phone,
      forPetName: input.forPetName || 'Mochi',
      linkedSpaBookingCode:
        input.fulfillmentType === OrderFulfillmentType.SPA_PICKUP_BUNDLE ? 'SPA-LIVE' : null,
      linkedSpaPickupTime:
        input.fulfillmentType === OrderFulfillmentType.SPA_PICKUP_BUNDLE
          ? new Date(Date.now() + 75 * 60_000).toISOString()
          : null,
      fulfillmentType: input.fulfillmentType,
      status: isPosDone ? OrderStatus.COMPLETED : OrderStatus.PENDING,
      paymentMethod: PaymentMethod.VIETQR,
      paymentStatus: isPosDone ? PaymentStatus.PAID : PaymentStatus.UNPAID,
      subtotalVnd,
      discountVnd: input.discountVnd,
      shippingFeeVnd: input.shippingFeeVnd,
      totalVnd,
      vietQrImageUrl: qr.qrImageUrl,
      vietQrTransferContent: qr.transferContent,
      createdAt: new Date().toISOString(),
      items: input.items.map((it) => ({
        productId: it.productId,
        productName: it.productName,
        quantity: it.quantity,
        unitPriceVnd: it.unitPriceVnd,
        safetyFlagSnapshot: 'SAFE_MATCH',
      })),
    };

    this.state.orders.unshift(order);

    const earnedCoins = Math.max(5, Math.floor(totalVnd / 10_000));
    if (viewer.role === UserRole.CUSTOMER && actor) {
      actor.pawCoins += earnedCoins;
    }

    this.bumpVersionAndBroadcast({
      eventType: 'SHOP_ORDER_CREATED',
      title: `[${branch.code}] Đơn hàng mới ${order.orderCode} (${totalVnd.toLocaleString('vi-VN')}đ)`,
      body:
        input.fulfillmentType === OrderFulfillmentType.SPA_PICKUP_BUNDLE
          ? `Khách ${order.customerName} đặt gom đơn nhận lúc đón bé ${order.forPetName} tại quầy Lễ tân ${branch.name}!`
          : `${order.customerName} đặt ${order.items.length} mặt hàng tại ${branch.name}.`,
      rawCategory: 'SMART_PANTRY',
      branchId: branch.id,
      branchName: branch.name,
      targetUserIds: viewer.role === UserRole.CUSTOMER ? [viewer.userId] : [],
      targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST],
      actorName: actor?.fullName || 'Khách hàng',
      actorRole: viewer.role,
      deepLinkWeb: '/pos-shop',
      deepLinkMobile: '/(tabs)/shop',
    });

    return order;
  }

  public updateOrderStatus(
    viewer: RequestUser,
    orderId: string,
    status: OrderStatus,
    markPaid = false,
  ): OrderCardDto {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    this.assertBranchAccess(viewer, order.branchId);
    const actor = this.state.users.find((u) => u.id === viewer.userId);
    const customer = this.state.users.find((u) => u.phone === order.customerPhone);

    order.status = status;
    if (markPaid || status === OrderStatus.COMPLETED) {
      order.paymentStatus = PaymentStatus.PAID;
    }

    const statusLabelVi =
      status === OrderStatus.PACKED_AT_COUNTER
        ? `Túi hàng ${order.orderCode} đã được Lễ tân gói sẵn tại quầy chờ bạn đón bé!`
        : status === OrderStatus.COMPLETED
          ? `Đơn hàng ${order.orderCode} đã thanh toán & giao thành công!`
          : status === OrderStatus.CANCELLED
            ? `Đơn hàng ${order.orderCode} đã hủy & hoàn trả tồn kho chi nhánh.`
            : `Đơn hàng ${order.orderCode} chuyển sang trạng thái ${status}.`;

    this.bumpVersionAndBroadcast({
      eventType: 'SHOP_ORDER_UPDATED',
      title: `Cập nhật đơn ${order.orderCode} • ${order.branchName}`,
      body: statusLabelVi,
      rawCategory: 'SMART_PANTRY',
      branchId: order.branchId,
      branchName: order.branchName,
      targetUserIds: customer ? [customer.id] : [],
      targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST],
      actorName: actor?.fullName || 'Lễ tân POS',
      actorRole: viewer.role,
      deepLinkWeb: '/pos-shop',
      deepLinkMobile: '/(tabs)/shop',
    });

    return order;
  }

  public triggerEmergencySos(
    viewer: RequestUser,
    input: {
      petId: string;
      branchId?: string;
      emergencyType: string;
      symptomSummary: string;
      etaMinutes?: number;
    },
  ): SosAlertCardDto {
    const actor = this.state.users.find((u) => u.id === viewer.userId);
    const pet =
      this.state.pets.find((p) => p.id === input.petId) ||
      this.state.pets.find((p) => p.ownerId === viewer.userId) ||
      this.state.pets[0];
    const branch = this.findBranch(input.branchId || actor?.defaultBranchId || 'br-q1');

    const sos: SosAlertCardDto = {
      id: `sos-${Date.now()}`,
      branchId: branch.id,
      branchName: branch.name,
      customerName: actor?.fullName || pet.ownerName,
      customerPhone: actor?.phone || pet.ownerPhone,
      petId: pet.id,
      petName: pet.name,
      petSpecies: pet.species,
      petBreed: pet.breed,
      petWeightKg: pet.weightKg,
      criticalAllergies: pet.allergies.map((a) => `${a.allergenName} (${a.severity})`),
      emergencyType: input.emergencyType,
      symptomSummary: input.symptomSummary,
      etaMinutes: input.etaMinutes ?? 10,
      status: SosAlertStatus.INCOMING,
      createdAt: new Date().toISOString(),
      acknowledgedAt: null,
    };

    this.state.sosAlerts.unshift(sos);
    const familyIds = this.resolvePetFamilyUserIds(pet, viewer.userId);

    this.bumpVersionAndBroadcast({
      eventType: 'SOS_EMERGENCY_TRIGGERED',
      title: `CẤP CỨU SOS KHẨN CẤP [${branch.code}]: Bé ${pet.name} (${sos.etaMinutes} phút tới!)`,
      body: `${sos.emergencyType} — "${sos.symptomSummary}". Dị ứng cần lưu ý: ${
        sos.criticalAllergies.join(', ') || 'Không có'
      }.`,
      rawCategory: 'MEDICATION',
      branchId: branch.id,
      branchName: branch.name,
      targetUserIds: familyIds,
      targetRoles: [UserRole.ADMIN, UserRole.VET, UserRole.RECEPTIONIST],
      actorName: sos.customerName,
      actorRole: viewer.role,
      deepLinkWeb: '/vet-clinic',
      deepLinkMobile: '/(tabs)/vet-care',
    });

    return sos;
  }

  public updateSosStatus(
    viewer: RequestUser,
    sosId: string,
    status: SosAlertStatus,
  ): SosAlertCardDto {
    const sos = this.state.sosAlerts.find((s) => s.id === sosId);
    if (!sos) throw new NotFoundException('Không tìm thấy ca cấp cứu SOS');

    this.assertBranchAccess(viewer, sos.branchId);
    const actor = this.state.users.find((u) => u.id === viewer.userId);
    const pet = this.state.pets.find((p) => p.id === sos.petId);
    const customer = this.state.users.find((u) => u.phone === sos.customerPhone);
    const familyIds = this.resolvePetFamilyUserIds(pet, customer?.id);

    sos.status = status;
    sos.acknowledgedAt = new Date().toISOString();

    this.bumpVersionAndBroadcast({
      eventType: 'SOS_EMERGENCY_UPDATED',
      title: `Bác sĩ ${sos.branchName} đã mở sẵn Phòng Cấp Cứu đón bé ${sos.petName}!`,
      body: `${actor?.fullName || 'Bác sĩ trực'} đã đọc hồ sơ dị ứng của bé và chuẩn bị đầy đủ dụng cụ cấp cứu.`,
      rawCategory: 'MEDICATION',
      branchId: sos.branchId,
      branchName: sos.branchName,
      targetUserIds: familyIds,
      targetRoles: [UserRole.ADMIN, UserRole.VET, UserRole.RECEPTIONIST],
      actorName: actor?.fullName || 'Bác sĩ Thú Y',
      actorRole: viewer.role,
      deepLinkWeb: '/vet-clinic',
      deepLinkMobile: '/(tabs)/vet-care',
    });

    return sos;
  }

  public createMedicalRecord(
    viewer: RequestUser,
    input: {
      petId: string;
      weightAtVisitKg: number;
      temperatureC: number;
      symptoms: string;
      diagnosis: string;
      recommendedProductIds: string[];
      medicineName: string;
      dosageInstruction: string;
    },
  ): MedicalRecordCardDto {
    const actor = this.state.users.find((u) => u.id === viewer.userId);
    const branchId = viewer.branchId || 'br-q1';
    this.assertBranchAccess(viewer, branchId);
    const branch = this.findBranch(branchId);

    const pet = this.state.pets.find((p) => p.id === input.petId) || this.state.pets[0];
    const today = new Date().toISOString().slice(0, 10);
    const nextWeek = new Date(Date.now() + 7 * 86_400_000).toISOString();

    const record: MedicalRecordCardDto & { branchId: string; customerId: string } = {
      id: `med-${Date.now()}`,
      branchId: branch.id,
      customerId: pet.ownerId,
      petId: pet.id,
      petName: pet.name,
      vetName: actor?.fullName || 'BS. Đỗ Hoàng Nam',
      visitDate: new Date().toISOString(),
      weightAtVisitKg: input.weightAtVisitKg,
      temperatureC: input.temperatureC,
      symptoms: input.symptoms,
      diagnosis: input.diagnosis,
      treatmentNotes: 'Uống thuốc đúng cữ 08:00 & 20:00 sau ăn, chống uống trùng liều gia đình.',
      attachmentUrls: [],
      nextFollowUpDate: nextWeek,
      generalAdvice: 'Sử dụng thức ăn y tế chuyên biệt theo chỉ định của Bác sĩ.',
      recommendedProductIds: input.recommendedProductIds,
      todayDoseSchedule: [
        {
          prescriptionItemId: `pi-${Date.now()}-1`,
          medicineName: input.medicineName,
          dosageInstruction: input.dosageInstruction,
          scheduledDate: today,
          scheduledTime: '08:00',
          isCompleted: false,
          completedByName: null,
          completedAt: null,
        },
        {
          prescriptionItemId: `pi-${Date.now()}-2`,
          medicineName: input.medicineName,
          dosageInstruction: input.dosageInstruction,
          scheduledDate: today,
          scheduledTime: '20:00',
          isCompleted: false,
          completedByName: null,
          completedAt: null,
        },
      ],
      followUpCheck: {
        id: `fu-${Date.now()}`,
        dueAt: new Date(Date.now() + 3 * 86_400_000).toISOString(),
        promptQuestion: `Sau 3 ngày điều trị "${input.diagnosis}", tình trạng bé ${pet.name} đã đỡ hơn chưa ạ?`,
        ownerReplyNote: null,
        ownerPhotoUrls: [],
        vetFeedbackNote: null,
        repliedAt: null,
      },
    };

    this.state.medicalRecords.unshift(record);
    const familyIds = this.resolvePetFamilyUserIds(pet, pet.ownerId);

    this.bumpVersionAndBroadcast({
      eventType: 'MEDICAL_RECORD_CREATED',
      title: `Đơn thuốc & Bệnh án mới cho bé ${pet.name} (${record.vetName})`,
      body: `Chẩn đoán: "${record.diagnosis}". Đã bật lịch nhắc thuốc 08:00/20:00 & gắn nhãn Hạt Y Tế khuyên dùng ở Cửa hàng!`,
      rawCategory: 'MEDICATION',
      branchId: branch.id,
      branchName: branch.name,
      targetUserIds: familyIds,
      targetRoles: [UserRole.ADMIN, UserRole.VET, UserRole.RECEPTIONIST],
      actorName: record.vetName,
      actorRole: viewer.role,
      deepLinkWeb: '/vet-clinic',
      deepLinkMobile: '/(tabs)/vet-care',
    });

    return record;
  }

  public tickMedicationDose(
    viewer: RequestUser,
    recordId: string | undefined,
    scheduledTime: string,
  ): { alreadyTaken: boolean; message: string; record: MedicalRecordCardDto } {
    const actor = this.state.users.find((u) => u.id === viewer.userId);
    const record =
      (recordId
        ? this.state.medicalRecords.find((r) => r.id === recordId)
        : this.state.medicalRecords.find((r) => r.customerId === viewer.userId)) ||
      this.state.medicalRecords[0];

    const dose = record.todayDoseSchedule.find((d) => d.scheduledTime === scheduledTime);
    if (!dose) {
      throw new NotFoundException('Không tìm thấy cữ thuốc cần đánh dấu');
    }
    if (dose.isCompleted) {
      return {
        alreadyTaken: true,
        message: `Cữ ${scheduledTime} đã được ${dose.completedByName} cho bé uống rồi — khóa chống uống trùng liều!`,
        record,
      };
    }

    dose.isCompleted = true;
    dose.completedByName = actor?.fullName || 'Gia đình bé';
    dose.completedAt = new Date().toISOString();

    const pet = this.state.pets.find((p) => p.id === record.petId);
    const familyIds = this.resolvePetFamilyUserIds(pet, record.customerId);
    const branch = this.findBranch(record.branchId);

    this.bumpVersionAndBroadcast({
      eventType: 'MEDICATION_DOSE_TICKED',
      title: `${dose.completedByName} vừa cho bé ${record.petName} uống cữ thuốc ${scheduledTime}`,
      body: `${dose.medicineName} (${dose.dosageInstruction}) — Đã khóa cữ để tránh người nhà cho uống trùng!`,
      rawCategory: 'MEDICATION',
      branchId: branch.id,
      branchName: branch.name,
      targetUserIds: familyIds,
      targetRoles: [UserRole.ADMIN, UserRole.VET],
      actorName: dose.completedByName,
      actorRole: viewer.role,
      deepLinkWeb: '/vet-clinic',
      deepLinkMobile: '/(tabs)/vet-care',
    });

    return {
      alreadyTaken: false,
      message: `${dose.completedByName} đã tick hoàn thành cữ ${scheduledTime}. Đã đồng bộ ngay sang Bác sĩ & cả gia đình!`,
      record,
    };
  }

  public replyFollowUp(
    viewer: RequestUser,
    followUpId: string | undefined,
    note: string,
  ): MedicalRecordCardDto {
    const actor = this.state.users.find((u) => u.id === viewer.userId);
    const record =
      this.state.medicalRecords.find((r) => r.followUpCheck?.id === followUpId) ||
      this.state.medicalRecords[0];

    if (!record.followUpCheck) {
      throw new NotFoundException('Không tìm thấy mục tái khám 3 ngày');
    }

    const pet = this.state.pets.find((p) => p.id === record.petId);
    const familyIds = this.resolvePetFamilyUserIds(pet, record.customerId);
    const branch = this.findBranch(record.branchId);

    if (viewer.role === UserRole.CUSTOMER) {
      record.followUpCheck.ownerReplyNote = note;
      record.followUpCheck.repliedAt = new Date().toISOString();
      this.bumpVersionAndBroadcast({
        eventType: 'FOLLOWUP_REPLIED',
        title: `Phản hồi sau 3 ngày khám của bé ${record.petName}`,
        body: `Chủ nuôi nhắn Bác sĩ: "${note}"`,
        rawCategory: 'MEDICATION',
        branchId: branch.id,
        branchName: branch.name,
        targetUserIds: familyIds,
        targetRoles: [UserRole.ADMIN, UserRole.VET],
        actorName: actor?.fullName || 'Chủ nuôi',
        actorRole: viewer.role,
        deepLinkWeb: '/vet-clinic',
        deepLinkMobile: '/(tabs)/vet-care',
      });
    } else {
      this.assertBranchAccess(viewer, record.branchId);
      record.followUpCheck.vetFeedbackNote = note;
      this.bumpVersionAndBroadcast({
        eventType: 'FOLLOWUP_REPLIED',
        title: `Bác sĩ ${actor?.fullName || record.vetName} vừa nhắn lời dặn cho bé ${record.petName}`,
        body: `"${note}"`,
        rawCategory: 'MEDICATION',
        branchId: branch.id,
        branchName: branch.name,
        targetUserIds: familyIds,
        targetRoles: [UserRole.ADMIN, UserRole.VET],
        actorName: actor?.fullName || record.vetName,
        actorRole: viewer.role,
        deepLinkWeb: '/vet-clinic',
        deepLinkMobile: '/(tabs)/vet-care',
      });
    }

    return record;
  }

  public sendRemoteHotelTreatOrDiary(
    viewer: RequestUser,
    payload: {
      appointmentId?: string;
      treatName?: string;
      priceVnd?: number;
      appetiteStatus?: string;
      pottyStatus?: string;
      moodStatus?: string;
      staffCaption?: string;
    },
  ): BoardingSessionCardDto {
    const actor = this.state.users.find((u) => u.id === viewer.userId);
    const session =
      (payload.appointmentId
        ? this.state.hotelSessions.find((h) => h.appointmentId === payload.appointmentId)
        : this.state.hotelSessions[0]) || this.state.hotelSessions[0];

    const branch = this.findBranch(session.branchId);
    const pet = this.state.pets.find((p) => p.id === session.petId);
    const familyIds = this.resolvePetFamilyUserIds(pet, session.customerId);

    if (payload.treatName) {
      session.remoteTreatsSent.unshift({
        treatName: payload.treatName,
        priceVnd: payload.priceVnd ?? 15000,
        sentAt: new Date().toISOString(),
      });
      this.bumpVersionAndBroadcast({
        eventType: 'HOTEL_UPDATE',
        title: `[Pet Hotel ${session.cageCode}] Khách đặt thêm súp thưởng cho bé ${session.petName}`,
        body: `Món: ${payload.treatName} (+${(payload.priceVnd ?? 15000).toLocaleString('vi-VN')}đ) tại ${branch.name}.`,
        rawCategory: 'SMART_PANTRY',
        branchId: branch.id,
        branchName: branch.name,
        targetUserIds: familyIds,
        targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.VET],
        actorName: actor?.fullName || session.ownerName,
        actorRole: viewer.role,
        deepLinkWeb: '/pet-hotel',
        deepLinkMobile: '/(tabs)/vet-care',
      });
    } else if (payload.appetiteStatus) {
      this.assertBranchAccess(viewer, session.branchId);
      session.diaries.unshift({
        id: `diary-${Date.now()}`,
        diaryDate: new Date().toISOString(),
        mediaUrl: '/uploads/boarding-diary/pet-story.mp4',
        appetiteStatus: payload.appetiteStatus,
        pottyStatus: payload.pottyStatus || 'Bình thường sạch sẽ',
        moodStatus: payload.moodStatus || 'Vui vẻ quấn người',
        staffCaption: payload.staffCaption || null,
      });
      this.bumpVersionAndBroadcast({
        eventType: 'HOTEL_UPDATE',
        title: `Nhật ký Pet Hotel mới từ phòng ${session.cageCode} của bé ${session.petName}!`,
        body: `Ăn uống: ${payload.appetiteStatus} • "${payload.staffCaption || 'Bé rất ngoan và vui vẻ!'}"`,
        rawCategory: 'SPA_PROGRESS',
        branchId: branch.id,
        branchName: branch.name,
        targetUserIds: familyIds,
        targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.VET],
        actorName: actor?.fullName || 'Nhân sự Pet Hotel',
        actorRole: viewer.role,
        deepLinkWeb: '/pet-hotel',
        deepLinkMobile: '/(tabs)/vet-care',
      });
    }

    return session;
  }

  public sendAdminPromoBroadcast(
    viewer: RequestUser,
    input: { targetCustomerId?: string; title: string; body: string },
  ): LiveNotificationDto {
    if (viewer.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Chỉ Chủ chuỗi ADMIN mới có quyền phát thông báo ưu đãi');
    }
    const actor = this.state.users.find((u) => u.id === viewer.userId);
    const created = this.bumpVersionAndBroadcast({
      eventType: 'ADMIN_PROMO_BROADCAST',
      title: input.title,
      body: input.body,
      rawCategory: 'BIRTHDAY_PROMO',
      branchId: null,
      branchName: 'Toàn chuỗi Pawfect Care',
      targetUserIds: input.targetCustomerId ? [input.targetCustomerId] : [],
      targetRoles: [UserRole.CUSTOMER, UserRole.ADMIN],
      actorName: actor?.fullName || 'Chủ chuỗi Pawfect Care',
      actorRole: UserRole.ADMIN,
      deepLinkWeb: '/dashboard',
      deepLinkMobile: '/(tabs)/loyalty',
    });
    return this.toViewerNotificationDto(created!, viewer.userId);
  }

  public markNotificationRead(viewer: RequestUser, notificationId?: string): void {
    for (const n of this.state.notifications) {
      if (!notificationId || n.id === notificationId) {
        if (!n.readByUserIds.includes(viewer.userId)) {
          n.readByUserIds.push(viewer.userId);
        }
      }
    }
    this.saveToDisk();
  }

  // ==========================================================================
  // SNAPSHOT BUILDER WITH STRICT ROLE + BRANCH ISOLATION & PII MASKING
  // ==========================================================================

  public getSnapshotForViewer(
    viewer: RequestUser,
    requestedBranchId?: string | null,
  ): LiveCenterSnapshotDto {
    const effectiveBranchId = this.resolveEffectiveBranchId(viewer, requestedBranchId);

    const visibleNotifications = this.state.notifications
      .filter((n) =>
        isLiveNotificationVisibleToViewer({
          notif: n,
          viewerUserId: viewer.userId,
          viewerRole: viewer.role,
          viewerBranchId: viewer.branchId ?? null,
          adminBranchFilter: effectiveBranchId,
        }),
      )
      .slice(0, 50)
      .map((n) => this.toViewerNotificationDto(n, viewer.userId));

    const unreadNotificationCount = visibleNotifications.filter((n) => !n.isRead).length;

    if (viewer.role === UserRole.CUSTOMER) {
      const me = this.state.users.find((u) => u.id === viewer.userId);
      const myPets = this.state.pets
        .filter(
          (p) =>
            p.ownerId === viewer.userId ||
            (me?.phone && p.coOwners.some((co) => co.memberPhone === me.phone)),
        )
        .map((p) => this.sanitizePetForViewer(p, UserRole.CUSTOMER));

      const myPetIds = new Set(myPets.map((p) => p.id));

      return {
        version: this.state.version,
        serverTime: new Date().toISOString(),
        viewerRole: viewer.role,
        viewerBranchId: null,
        effectiveBranchFilter: effectiveBranchId,
        branches: this.listBranches(),
        pets: myPets,
        spaAppointments: this.state.spaAppointments
          .filter((a) => a.customerId === viewer.userId || myPetIds.has(a.petId))
          .map((a) => this.sanitizeSpaForViewer(a, UserRole.CUSTOMER)),
        orders: this.state.orders.filter(
          (o) => me && o.customerPhone === me.phone,
        ),
        sosAlerts: this.state.sosAlerts.filter((s) => myPetIds.has(s.petId)),
        medicalRecords: this.state.medicalRecords.filter(
          (m) => m.customerId === viewer.userId || myPetIds.has(m.petId),
        ),
        hotelSessions: this.state.hotelSessions.filter(
          (h) => h.customerId === viewer.userId || myPetIds.has(h.petId),
        ),
        notifications: visibleNotifications,
        unreadNotificationCount,
      };
    }

    // STAFF (RECEPTIONIST / GROOMER / VET) & ADMIN
    const filterByBranch = <T extends { branchId: string }>(items: T[]): T[] =>
      effectiveBranchId ? items.filter((it) => it.branchId === effectiveBranchId) : items;

    return {
      version: this.state.version,
      serverTime: new Date().toISOString(),
      viewerRole: viewer.role,
      viewerBranchId: viewer.branchId ?? null,
      effectiveBranchFilter: effectiveBranchId,
      branches: this.listBranches(),
      staffAccounts:
        viewer.role === UserRole.ADMIN
          ? this.listStaffAccounts(effectiveBranchId || undefined)
          : undefined,
      pets: this.state.pets.map((p) => this.sanitizePetForViewer(p, viewer.role)),
      spaAppointments: filterByBranch(this.state.spaAppointments).map((a) =>
        this.sanitizeSpaForViewer(a, viewer.role),
      ),
      orders:
        viewer.role === UserRole.GROOMER || viewer.role === UserRole.VET
          ? [] // Groomer & Vet không xem doanh thu đơn hàng POS!
          : filterByBranch(this.state.orders),
      sosAlerts:
        viewer.role === UserRole.GROOMER
          ? []
          : filterByBranch(this.state.sosAlerts),
      medicalRecords:
        viewer.role === UserRole.GROOMER
          ? []
          : filterByBranch(this.state.medicalRecords),
      hotelSessions:
        viewer.role === UserRole.GROOMER
          ? []
          : filterByBranch(this.state.hotelSessions),
      notifications: visibleNotifications,
      unreadNotificationCount,
    };
  }

  // ==========================================================================
  // PRIVATE MAPPERS & INITIAL 3-BRANCH SEED DATA
  // ==========================================================================

  private resolvePetFamilyUserIds(pet: PetCardDto | undefined, fallbackUserId?: string): string[] {
    const ids = new Set<string>();
    if (fallbackUserId) ids.add(fallbackUserId);
    if (pet) {
      ids.add(pet.ownerId);
      for (const co of pet.coOwners) {
        if (co.memberPhone) {
          const coUser = this.state.users.find((u) => u.phone === co.memberPhone);
          if (coUser) ids.add(coUser.id);
        }
      }
    }
    return Array.from(ids);
  }

  private sanitizePetForViewer(pet: PetCardDto, role: UserRole): PetCardDto {
    if (role === UserRole.CUSTOMER) {
      const copy = { ...pet };
      delete copy.internalNotes;
      return copy;
    }
    return {
      ...pet,
      ownerPhone: maskCustomerPhoneForRole(pet.ownerPhone, role),
      coOwners: pet.coOwners.map((co) => ({
        ...co,
        memberPhone: co.memberPhone ? maskCustomerPhoneForRole(co.memberPhone, role) : null,
      })),
    };
  }

  private sanitizeSpaForViewer(appt: SpaAppointmentCardDto, role: UserRole): SpaAppointmentCardDto {
    if (role === UserRole.CUSTOMER) {
      const copy = { ...appt };
      delete copy.petInternalNotes;
      return copy;
    }
    return {
      ...appt,
      customerPhone: maskCustomerPhoneForRole(appt.customerPhone, role),
      // Groomer không xem giá tiền tài chính
      ...(role === UserRole.GROOMER
        ? { originalPriceVnd: 0, happyHourDiscountVnd: 0, finalPriceVnd: 0 }
        : {}),
    };
  }

  private toViewerNotificationDto(
    n: LiveStoredNotification,
    viewerUserId: string,
  ): LiveNotificationDto {
    return {
      id: n.id,
      eventType: n.eventType,
      title: n.title,
      body: n.body,
      rawCategory: n.rawCategory,
      branchId: n.branchId,
      branchName: n.branchName,
      targetUserIds: n.targetUserIds,
      targetRoles: n.targetRoles,
      actorName: n.actorName,
      actorRole: n.actorRole,
      deepLinkWeb: n.deepLinkWeb,
      deepLinkMobile: n.deepLinkMobile,
      isRead: n.readByUserIds.includes(viewerUserId),
      createdAt: n.createdAt,
    };
  }

  private issueTokens(user: LiveStoredUser): AuthTokensResponseDto {
    const accessToken = this.jwtTokens.signAccessToken({
      id: user.id,
      phone: user.phone,
      role: user.role,
      branchId: user.branchId,
    });
    const refreshToken = this.jwtTokens.signRefreshToken({
      id: user.id,
      phone: user.phone,
      role: user.role,
      branchId: user.branchId,
    });
    user.refreshTokenHash = sha256Hex(refreshToken);
    user.lastLoginAt = new Date().toISOString();
    this.saveToDisk();
    return {
      accessToken,
      refreshToken,
      user: this.mapAuthUserDto(user),
    };
  }

  private mapAuthUserDto(user: LiveStoredUser): AuthUserProfileDto {
    const branch = user.branchId
      ? this.state.branches.find((b) => b.id === user.branchId)
      : null;
    const tier =
      user.role === UserRole.CUSTOMER
        ? evaluateMembershipTierByCoins(user.pawCoins).tier
        : MembershipTier.DIAMOND;

    return {
      id: user.id,
      phone: user.phone,
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      membershipTier: tier,
      pawCoins: user.pawCoins,
      branchId: user.branchId,
      branchName:
        user.role === UserRole.ADMIN
          ? 'Toàn chuỗi Pawfect Care (3 cơ sở)'
          : branch?.name ?? null,
      staffTitle: user.staffTitle,
      googleLinked: Boolean(user.googleId),
      needsPhoneOnboarding:
        user.role === UserRole.CUSTOMER &&
        (!user.isPhoneVerified || user.phone.startsWith('G-')),
      defaultBranchId: user.defaultBranchId,
    };
  }

  private mapStaffDto(u: LiveStoredUser): StaffAccountSummaryDto {
    const branch = u.branchId ? this.state.branches.find((b) => b.id === u.branchId) : null;
    return {
      id: u.id,
      fullName: u.fullName,
      phone: u.phone,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      branchId: u.branchId,
      branchName:
        u.role === UserRole.ADMIN
          ? 'Toàn chuỗi Pawfect Care (3 cơ sở)'
          : branch?.name ?? null,
      title: u.staffTitle,
      specialties: u.specialties,
      ratingAvg: u.ratingAvg,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    };
  }

  private loadOrSeedInitialState(): LiveCenterPersistedState {
    if (fs.existsSync(this.dbFilePath)) {
      try {
        const parsed = JSON.parse(
          fs.readFileSync(this.dbFilePath, 'utf8'),
        ) as LiveCenterPersistedState;
        if (parsed && Array.isArray(parsed.users) && parsed.branches?.length >= 3) {
          return parsed;
        }
      } catch (err) {
        this.logger.warn(`Tạo mới dữ liệu mẫu do file cũ lỗi: ${(err as Error).message}`);
      }
    }

    const branches: BranchSummaryDto[] = [
      {
        id: 'br-q1',
        code: 'PAW-Q1',
        name: 'Pawfect Care Quận 1 — Flagship Spa & Clinic',
        phone: '0901234567',
        email: 'quan1@pawfectcare.vn',
        address: '128 Nguyễn Thị Minh Khai, Phường Võ Thị Sáu, Quận 1',
        city: 'TP. Hồ Chí Minh',
        openTime: '08:30',
        closeTime: '20:30',
        maxBathTubs: 5,
        maxGroomingTables: 5,
        maxVetRooms: 2,
        maxHotelCages: 16,
        isActive: true,
      },
      {
        id: 'br-td',
        code: 'PAW-TD',
        name: 'Pawfect Care Thảo Điền — Pet Boutique & Hotel',
        phone: '0901234888',
        email: 'thaodien@pawfectcare.vn',
        address: '45 Xuân Thủy, Phường Thảo Điền, TP. Thủ Đức',
        city: 'TP. Hồ Chí Minh',
        openTime: '08:30',
        closeTime: '21:00',
        maxBathTubs: 4,
        maxGroomingTables: 4,
        maxVetRooms: 2,
        maxHotelCages: 24,
        isActive: true,
      },
      {
        id: 'br-q7',
        code: 'PAW-Q7',
        name: 'Pawfect Care Phú Mỹ Hưng — Quận 7',
        phone: '0901234999',
        email: 'quan7@pawfectcare.vn',
        address: '88 Nguyễn Lương Bằng, Phú Mỹ Hưng, Quận 7',
        city: 'TP. Hồ Chí Minh',
        openTime: '08:30',
        closeTime: '20:30',
        maxBathTubs: 4,
        maxGroomingTables: 4,
        maxVetRooms: 2,
        maxHotelCages: 18,
        isActive: true,
      },
    ];

    const staffPwdHash = hashPassword('Pawfect@123');
    const custPwdHash = hashPassword('Khachhang@123');
    const nowIso = new Date().toISOString();
    const todayStr = nowIso.slice(0, 10);

    const staffUsers: LiveStoredUser[] = MULTI_BRANCH_STAFF_HINT.map((st, idx) => ({
      id: `staff-${idx + 1}`,
      phone: st.phone,
      isPhoneVerified: true,
      email: st.email,
      googleId: null,
      authProvider: AuthProvider.LOCAL,
      passwordHash: staffPwdHash,
      refreshTokenHash: null,
      fullName: st.labelVi.split(' (')[0],
      avatarUrl: null,
      birthDate: null,
      role: st.role,
      isActive: true,
      branchId: st.branchId,
      staffTitle: st.labelVi,
      specialties:
        st.role === UserRole.GROOMER
          ? ['Teddy Bear Poodle', 'Spa Mèo Không Stress']
          : st.role === UserRole.VET
            ? ['Nội Khoa & Da Liễu', 'Cấp Cứu SOS']
            : ['Điều Phối Quầy & POS'],
      ratingAvg: 4.96,
      defaultBranchId: st.branchId,
      pawCoins: 0,
      notifyMedication: true,
      notifySmartPantry: true,
      notifySpaRealtime: true,
      savedAddresses: [],
      createdAt: nowIso,
      lastLoginAt: nowIso,
    }));

    const customerUsers: LiveStoredUser[] = [
      {
        id: 'cust-1',
        phone: '0912345678',
        isPhoneVerified: true,
        email: 'me.mochi@gmail.com',
        googleId: null,
        authProvider: AuthProvider.LOCAL,
        passwordHash: custPwdHash,
        refreshTokenHash: null,
        fullName: 'Phạm Thảo Vy',
        avatarUrl: null,
        birthDate: null,
        role: UserRole.CUSTOMER,
        isActive: true,
        branchId: null,
        staffTitle: null,
        specialties: [],
        ratingAvg: null,
        defaultBranchId: 'br-q1',
        pawCoins: 340,
        notifyMedication: true,
        notifySmartPantry: true,
        notifySpaRealtime: true,
        savedAddresses: [
          {
            id: 'addr-home-1',
            label: 'Nhà riêng',
            recipientName: 'Phạm Thảo Vy',
            recipientPhone: '0912345678',
            fullAddress: 'Căn hộ B18-06, Vinhomes Golden River, Số 2 Tôn Đức Thắng',
            wardDistrict: 'Phường Bến Nghé, Quận 1',
            city: 'TP. Hồ Chí Minh',
            note: 'Gửi sảnh lễ tân Aqua 2',
            isDefault: true,
          },
        ],
        createdAt: nowIso,
        lastLoginAt: nowIso,
      },
      {
        id: 'cust-2',
        phone: '0912345679',
        isPhoneVerified: true,
        email: 'ba.mochi@gmail.com',
        googleId: null,
        authProvider: AuthProvider.LOCAL,
        passwordHash: custPwdHash,
        refreshTokenHash: null,
        fullName: 'Hoàng Gia Bảo',
        avatarUrl: null,
        birthDate: null,
        role: UserRole.CUSTOMER,
        isActive: true,
        branchId: null,
        staffTitle: null,
        specialties: [],
        ratingAvg: null,
        defaultBranchId: 'br-q1',
        pawCoins: 180,
        notifyMedication: true,
        notifySmartPantry: true,
        notifySpaRealtime: true,
        savedAddresses: [],
        createdAt: nowIso,
        lastLoginAt: nowIso,
      },
    ];

    const pets: PetCardDto[] = [
      {
        id: 'pet-mochi',
        ownerId: 'cust-1',
        ownerName: 'Phạm Thảo Vy',
        ownerPhone: '0912345678',
        name: 'Mochi',
        species: PetSpecies.DOG,
        breed: 'Toy Poodle',
        gender: PetGender.FEMALE,
        birthDate: '2024-05-15T00:00:00.000Z',
        weightKg: 3.8,
        coatLength: CoatLength.LONG,
        isNeutered: true,
        avatarUrl: null,
        equippedFrameCode: 'PINK_RIBBON_SPA',
        personalityTags: ['Ưa nịnh', 'Thích gãi bụng', 'Mắt long lanh'],
        qrTagCode: 'PAWTAG-MOCHI-001',
        emergencyContactNote: 'Bé dị ứng thịt gà! Xin gọi giúp Ba Mẹ bé nếu bé đi lạc.',
        weightLogs: [
          { id: 'w1', weightKg: 2.9, recordedAt: '2025-12-01T00:00:00.000Z', note: 'Tiêm nhắc' },
          { id: 'w2', weightKg: 3.4, recordedAt: '2026-06-01T00:00:00.000Z', note: 'Tắm hè' },
          { id: 'w3', weightKg: 3.8, recordedAt: '2026-11-15T00:00:00.000Z', note: 'Khỏe mạnh' },
        ],
        allergies: [
          {
            id: 'al-1',
            category: AllergyCategory.FOOD,
            allergenName: 'Thịt gà',
            severity: AllergySeverity.SEVERE,
            reactionNote: 'Mẩn đỏ bụng và ngứa tai.',
          },
        ],
        coOwners: [
          {
            id: 'co-1',
            relationLabel: 'Ba Gia Bảo',
            role: CoOwnerRole.FAMILY_MEMBER,
            inviteCode: 'FAM-MOCHI-DAD',
            acceptedAt: '2026-01-10T00:00:00.000Z',
            memberName: 'Hoàng Gia Bảo',
            memberPhone: '0912345679',
          },
        ],
        unlockedBadges: [{ code: 'PINK_RIBBON_SPA', name: 'Nơ Hồng Thơm Phức', iconEmoji: '🎀' }],
        preferredStyleSummary: 'Teddy Bear Mặt Gấu Bông Tròn • Lưỡi 6mm • Hương Đào Sữa',
        internalNotes: [
          {
            id: 'in-1',
            warningTag: 'Sợ tiếng máy sấy mạnh',
            content: 'Bật máy sấy nấc nhẹ vùng đầu và đeo chụp tai chống ồn thì Mochi nằm rất ngoan.',
            isPinned: true,
            authorName: 'Lê Ngọc Mai (Groomer Q1)',
            createdAt: nowIso,
          },
        ],
      },
      {
        id: 'pet-bo',
        ownerId: 'cust-1',
        ownerName: 'Phạm Thảo Vy',
        ownerPhone: '0912345678',
        name: 'Bơ',
        species: PetSpecies.CAT,
        breed: 'Anh Lông Ngắn',
        gender: PetGender.MALE,
        birthDate: '2023-11-20T00:00:00.000Z',
        weightKg: 4.6,
        coatLength: CoatLength.SHORT,
        isNeutered: true,
        avatarUrl: null,
        equippedFrameCode: 'BRAVE_VACCINE_HERO',
        personalityTags: ['Trầm tính', 'Mê súp cá hồi', 'Nằm im khi tắm'],
        qrTagCode: 'PAWTAG-BO-002',
        emergencyContactNote: 'Mèo nhà nhút nhát, xin giữ bé nơi kín gió và gọi giúp chủ.',
        weightLogs: [
          { id: 'wb1', weightKg: 3.9, recordedAt: '2025-11-01T00:00:00.000Z', note: '1 tuổi' },
          { id: 'wb2', weightKg: 4.6, recordedAt: '2026-11-20T00:00:00.000Z', note: 'Tròn ủm' },
        ],
        allergies: [],
        coOwners: [
          {
            id: 'co-2',
            relationLabel: 'Ba Gia Bảo',
            role: CoOwnerRole.FAMILY_MEMBER,
            inviteCode: 'FAM-BO-DAD',
            acceptedAt: '2026-01-10T00:00:00.000Z',
            memberName: 'Hoàng Gia Bảo',
            memberPhone: '0912345679',
          },
        ],
        unlockedBadges: [
          { code: 'BRAVE_VACCINE_HERO', name: 'Dũng Sĩ Tiêm Phòng', iconEmoji: '🛡️' },
        ],
        preferredStyleSummary: 'Tắm thảo dược bạc hà & chải lông rụng',
        internalNotes: [],
      },
    ];

    const spaAppointments: SpaAppointmentCardDto[] = [
      {
        id: 'appt-mochi-q1',
        bookingCode: 'SPA-Q1-1088',
        branchId: 'br-q1',
        branchName: branches[0].name,
        customerId: 'cust-1',
        customerName: 'Phạm Thảo Vy',
        customerPhone: '0912345678',
        petId: 'pet-mochi',
        petName: 'Mochi',
        petSpecies: PetSpecies.DOG,
        petBreed: 'Toy Poodle',
        petWeightKg: 3.8,
        petCoatLength: CoatLength.LONG,
        serviceId: 'srv-full-groom',
        serviceName: 'Trọn Gói Tắm Dưỡng & Cắt Tỉa Tạo Kiểu Hàn Quốc',
        serviceEmoji: '✂️',
        assignedStaffUserId: 'staff-3',
        assignedStaffName: 'Lê Ngọc Mai',
        groomingStyleName: 'Teddy Bear Mặt Gấu Bông Tròn',
        scheduledAt: new Date(`${todayStr}T09:30:00`).toISOString(),
        estimatedEndAt: new Date(`${todayStr}T11:45:00`).toISOString(),
        estimatedDurationMin: 135,
        status: AppointmentStatus.IN_PROGRESS,
        currentSpaStage: SpaStage.BATHING,
        originalPriceVnd: 385000,
        happyHourDiscountVnd: 58000,
        finalPriceVnd: 327000,
        customerNote: 'Xịt hương Đào sữa nhẹ nhàng cho bé nhé ạ',
        beforeImageUrl: 'before-mochi',
        afterImageUrl: null,
        preCheck: {
          id: 'pc-seed-1',
          flags: [PreCheckFlag.NORMAL_HEALTHY, PreCheckFlag.MATTED_FUR],
          photoUrls: [],
          staffNote: 'Lông sau tai bé hơi rối nhẹ, cô Mai xịt dưỡng gỡ rối êm trước khi tắm nhé!',
          referToVet: false,
          customerConfirmedAt: null,
          createdAt: nowIso,
        },
        trackingSteps: [],
        spaReportCard: null,
        savedFormula: null,
        petInternalNotes: pets[0].internalNotes,
      },
      {
        id: 'appt-bo-td',
        bookingCode: 'SPA-TD-2045',
        branchId: 'br-td',
        branchName: branches[1].name,
        customerId: 'cust-1',
        customerName: 'Phạm Thảo Vy',
        customerPhone: '0912345678',
        petId: 'pet-bo',
        petName: 'Bơ',
        petSpecies: PetSpecies.CAT,
        petBreed: 'Anh Lông Ngắn',
        petWeightKg: 4.6,
        petCoatLength: CoatLength.SHORT,
        serviceId: 'srv-bath',
        serviceName: 'Tắm Thảo Dược & Vệ Sinh 8 Bước',
        serviceEmoji: '🫧',
        assignedStaffUserId: 'staff-6',
        assignedStaffName: 'Phạm Minh Khôi',
        groomingStyleName: 'Chải lông rụng & tắm bọt bạc hà',
        scheduledAt: new Date(`${todayStr}T13:30:00`).toISOString(),
        estimatedEndAt: new Date(`${todayStr}T14:30:00`).toISOString(),
        estimatedDurationMin: 60,
        status: AppointmentStatus.CONFIRMED,
        currentSpaStage: SpaStage.CHECKED_IN,
        originalPriceVnd: 180000,
        happyHourDiscountVnd: 27000,
        finalPriceVnd: 153000,
        customerNote: 'Cơ sở Thảo Điền đón bé lúc 13:30',
        beforeImageUrl: null,
        afterImageUrl: null,
        preCheck: null,
        trackingSteps: [],
        spaReportCard: null,
        savedFormula: null,
        petInternalNotes: [],
      },
      {
        id: 'appt-corgi-q7',
        bookingCode: 'SPA-Q7-3099',
        branchId: 'br-q7',
        branchName: branches[2].name,
        customerId: 'cust-2',
        customerName: 'Hoàng Gia Bảo',
        customerPhone: '0912345679',
        petId: 'pet-mochi',
        petName: 'Mochi',
        petSpecies: PetSpecies.DOG,
        petBreed: 'Toy Poodle',
        petWeightKg: 3.8,
        petCoatLength: CoatLength.LONG,
        serviceId: 'srv-bath',
        serviceName: 'Tắm Thảo Dược & Vệ Sinh 8 Bước',
        serviceEmoji: '🫧',
        assignedStaffUserId: 'staff-9',
        assignedStaffName: 'Hoàng Tuấn Kiệt',
        groomingStyleName: 'Tắm dưỡng thảo dược',
        scheduledAt: new Date(`${todayStr}T15:30:00`).toISOString(),
        estimatedEndAt: new Date(`${todayStr}T16:30:00`).toISOString(),
        estimatedDurationMin: 60,
        status: AppointmentStatus.CONFIRMED,
        currentSpaStage: SpaStage.CHECKED_IN,
        originalPriceVnd: 198000,
        happyHourDiscountVnd: 0,
        finalPriceVnd: 198000,
        customerNote: 'Cơ sở Phú Mỹ Hưng Quận 7',
        beforeImageUrl: null,
        afterImageUrl: null,
        preCheck: null,
        trackingSteps: [],
        spaReportCard: null,
        savedFormula: null,
        petInternalNotes: pets[0].internalNotes,
      },
    ];

    const qrSeed = buildVietQrTransferPayload({ amountVnd: 375000, orderCode: 'SHP-Q1-8801' });
    const orders: OrderCardDto[] = [
      {
        id: 'ord-q1-seed',
        orderCode: 'SHP-Q1-8801',
        branchId: 'br-q1',
        branchName: branches[0].name,
        customerName: 'Phạm Thảo Vy',
        customerPhone: '0912345678',
        forPetName: 'Mochi',
        linkedSpaBookingCode: 'SPA-Q1-1088',
        linkedSpaPickupTime: new Date(Date.now() + 60 * 60_000).toISOString(),
        fulfillmentType: OrderFulfillmentType.SPA_PICKUP_BUNDLE,
        status: OrderStatus.PENDING,
        paymentMethod: PaymentMethod.VIETQR,
        paymentStatus: PaymentStatus.UNPAID,
        subtotalVnd: 395000,
        discountVnd: 20000,
        shippingFeeVnd: 0,
        totalVnd: 375000,
        vietQrImageUrl: qrSeed.qrImageUrl,
        vietQrTransferContent: qrSeed.transferContent,
        createdAt: nowIso,
        items: [
          {
            productId: 'prd-salmon',
            productName: 'Hạt Cá Hồi Hữu Cơ Mượt Lông Poodle (Không Gà) 2kg',
            quantity: 1,
            unitPriceVnd: 395000,
            safetyFlagSnapshot: 'SAFE_MATCH',
          },
        ],
      },
    ];

    const medicalRecords: (MedicalRecordCardDto & { branchId: string; customerId: string })[] = [
      {
        id: 'med-mochi-q1',
        branchId: 'br-q1',
        customerId: 'cust-1',
        petId: 'pet-mochi',
        petName: 'Mochi',
        vetName: 'BS. Đỗ Hoàng Nam',
        visitDate: new Date(Date.now() - 2 * 86_400_000).toISOString(),
        weightAtVisitKg: 3.8,
        temperatureC: 38.5,
        symptoms: 'Ngứa tai trái và mẩn đỏ nhẹ vùng bụng.',
        diagnosis: 'Viêm da kích ứng dị ứng thực phẩm nhẹ',
        treatmentNotes: 'Uống thuốc giảm ngứa sau ăn & kiêng tuyệt đối thịt gà.',
        attachmentUrls: [],
        nextFollowUpDate: new Date(Date.now() + 5 * 86_400_000).toISOString(),
        generalAdvice: 'Chuyển sang dùng Hạt Y Tế Thủy Phân Royal Canin Hypoallergenic.',
        recommendedProductIds: ['VET-DOG-DERMA-15KG'],
        todayDoseSchedule: [
          {
            prescriptionItemId: 'pi-1',
            medicineName: 'Apoquel 3.6mg (Giảm ngứa dị ứng da)',
            dosageInstruction: '1/2 viên nén trộn pate sau ăn',
            scheduledDate: todayStr,
            scheduledTime: '08:00',
            isCompleted: true,
            completedByName: 'Hoàng Gia Bảo',
            completedAt: `${todayStr}T08:05:00.000Z`,
          },
          {
            prescriptionItemId: 'pi-2',
            medicineName: 'Apoquel 3.6mg (Giảm ngứa dị ứng da)',
            dosageInstruction: '1/2 viên nén trộn pate sau ăn',
            scheduledDate: todayStr,
            scheduledTime: '20:00',
            isCompleted: false,
            completedByName: null,
            completedAt: null,
          },
        ],
        followUpCheck: {
          id: 'fu-seed-1',
          dueAt: nowIso,
          promptQuestion:
            'Sau 3 ngày uống thuốc, vùng da bụng của bé Mochi hôm nay đã bớt đỏ ngứa chưa ạ?',
          ownerReplyNote: null,
          ownerPhotoUrls: [],
          vetFeedbackNote: null,
          repliedAt: null,
        },
      },
    ];

    const hotelSessions: (BoardingSessionCardDto & { branchId: string; customerId: string })[] = [
      {
        appointmentId: 'hotel-bo-td',
        branchId: 'br-td',
        customerId: 'cust-1',
        bookingCode: 'HTL-TD-88',
        cageCode: 'VIP-02',
        branchName: branches[1].name,
        petId: 'pet-bo',
        petName: 'Bơ',
        petSpecies: PetSpecies.CAT,
        petBreed: 'Anh Lông Ngắn',
        ownerName: 'Phạm Thảo Vy',
        checkInDate: new Date(Date.now() - 86_400_000).toISOString(),
        checkOutDate: new Date(Date.now() + 2 * 86_400_000).toISOString(),
        diaries: [
          {
            id: 'diary-seed-1',
            diaryDate: nowIso,
            mediaUrl: '/uploads/boarding-diary/bo-playing.mp4',
            appetiteStatus: 'Ăn sạch bát hạt cá hồi & pate tươi ngon lành',
            pottyStatus: 'Đi vệ sinh trong thau cát đậu nành khuôn đẹp',
            moodStatus: 'Nằm phơi bụng thư giãn & chơi cần câu lông vũ rất vui',
            staffCaption: 'Phòng VIP-02 Thảo Điền mát 26 độ, Bơ quấn các cô đòi gãi cằm suốt thôi ạ!',
          },
        ],
        remoteTreatsSent: [],
      },
    ];

    const notifications: LiveStoredNotification[] = [
      {
        id: 'ntf-seed-1',
        eventType: 'SPA_STAGE_UPDATED',
        title: '[PAW-Q1] Bé Mochi đang ở Bước 2/5: Đang tắm bọt thảo dược',
        body: 'Master Groomer Lê Ngọc Mai đang massage bọt yến mạch cho Mochi tại Cơ sở Quận 1.',
        rawCategory: 'SPA_PROGRESS',
        branchId: 'br-q1',
        branchName: branches[0].name,
        targetUserIds: ['cust-1', 'cust-2'],
        targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.GROOMER],
        actorName: 'Lê Ngọc Mai',
        actorRole: UserRole.GROOMER,
        deepLinkWeb: '/spa-board',
        deepLinkMobile: '/(tabs)/spa-tracker',
        readByUserIds: [],
        createdAt: nowIso,
      },
      {
        id: 'ntf-seed-2',
        eventType: 'SPA_APPOINTMENT_CREATED',
        title: '[PAW-TD] Lịch hẹn mới SPA-TD-2045 • Bé Bơ (13:30)',
        body: 'Lịch tắm thảo dược của bé Bơ tại Cơ sở Thảo Điền đã được xác nhận.',
        rawCategory: 'SPA_PROGRESS',
        branchId: 'br-td',
        branchName: branches[1].name,
        targetUserIds: ['cust-1'],
        targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.GROOMER],
        actorName: 'Phạm Thảo Vy',
        actorRole: UserRole.CUSTOMER,
        deepLinkWeb: '/calendar',
        deepLinkMobile: '/(tabs)/spa-tracker',
        readByUserIds: [],
        createdAt: nowIso,
      },
    ];

    const initial: LiveCenterPersistedState = {
      version: 1,
      branches,
      users: [...staffUsers, ...customerUsers],
      pets,
      spaAppointments,
      orders,
      sosAlerts: [],
      medicalRecords,
      hotelSessions,
      notifications,
    };

    this.state = initial;
    this.saveToDisk();
    return initial;
  }
}
