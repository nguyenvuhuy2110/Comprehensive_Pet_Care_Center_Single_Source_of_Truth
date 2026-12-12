import { Body, Controller, Delete, Get, Ip, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ChangePasswordSchema,
  CreateStaffAccountInput,
  CreateStaffAccountSchema,
  GoogleSignInInput,
  GoogleSignInSchema,
  LoginInput,
  LoginSchema,
  RefreshTokenSchema,
  RegisterCustomerInput,
  RegisterCustomerSchema,
  UpdateCustomerProfileInput,
  UpdateCustomerProfileSchema,
  UpdateStaffStatusInput,
  UpdateStaffStatusSchema,
  UpsertCustomerAddressInput,
  UpsertCustomerAddressSchema,
  UserRole,
} from '@pawfect/shared';
import { CurrentUser, Public, RequestUser, Roles } from '../../common/auth/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';
import { CustomerProfileService } from './customer-profile.service';

@ApiTags('Auth, Google Sign-In, Customer Profile & Staff RBAC')
@Controller()
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly customerProfileService: CustomerProfileService,
  ) {}

  @Public()
  @Post('auth/register')
  @ApiOperation({ summary: 'Đăng ký tài khoản Khách hàng mới' })
  register(@Body(new ZodValidationPipe(RegisterCustomerSchema)) body: RegisterCustomerInput) {
    return this.authService.registerCustomer(body);
  }

  @Public()
  @Post('auth/login')
  @ApiOperation({
    summary: 'Đăng nhập bằng SĐT/Email (Tích hợp Rate Limit chống dò mật khẩu & nâng cấp scrypt)',
  })
  login(@Body(new ZodValidationPipe(LoginSchema)) body: LoginInput, @Ip() clientIp: string) {
    return this.authService.login(body, clientIp);
  }

  @Public()
  @Post('auth/google')
  @ApiOperation({
    summary:
      'Đăng nhập / Đăng ký 1 chạm bằng Google OAuth 2.0 (Tự động liên kết tài khoản & lưu ảnh Google)',
  })
  googleSignIn(@Body(new ZodValidationPipe(GoogleSignInSchema)) body: GoogleSignInInput) {
    return this.authService.signInWithGoogle(body);
  }

  @Public()
  @Post('auth/refresh')
  @ApiOperation({ summary: 'Làm mới cặp JWT Access/Refresh Token' })
  refresh(@Body(new ZodValidationPipe(RefreshTokenSchema)) body: { refreshToken: string }) {
    return this.authService.refreshTokens(body.refreshToken);
  }

  @ApiBearerAuth()
  @Post('auth/logout')
  @ApiOperation({ summary: 'Đăng xuất và thu hồi Refresh Token trên máy chủ' })
  logout(@CurrentUser() user: RequestUser) {
    return this.authService.logout(user.userId);
  }

  @ApiBearerAuth()
  @Post('auth/change-password')
  @ApiOperation({ summary: 'Đổi mật khẩu tài khoản đang đăng nhập' })
  changePassword(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(ChangePasswordSchema))
    body: { currentPassword: string; newPassword: string },
  ) {
    return this.authService.changePassword(user.userId, body.currentPassword, body.newPassword);
  }

  @ApiBearerAuth()
  @Get('auth/me')
  @ApiOperation({ summary: 'Lấy hồ sơ phiên đăng nhập hiện tại, hạng thẻ & phạm vi chi nhánh' })
  me(@CurrentUser() user: RequestUser) {
    return this.authService.getMe(user.userId);
  }

  // --------------------------------------------------------------------------
  // LƯU & QUẢN LÝ HỒ SƠ KHÁCH HÀNG + SỔ ĐỊA CHỈ GIAO HÀNG (/api/customers/me)
  // --------------------------------------------------------------------------

  @ApiBearerAuth()
  @Get('customers/me')
  @ApiOperation({
    summary: 'Lấy toàn bộ Hồ sơ Khách hàng đã lưu, Cơ sở yêu thích, Tùy chọn thông báo & Sổ địa chỉ',
  })
  getMyCustomerProfile(@CurrentUser() user: RequestUser) {
    return this.customerProfileService.getMyFullProfile(user.userId);
  }

  @ApiBearerAuth()
  @Patch('customers/me')
  @ApiOperation({
    summary: 'Lưu cập nhật Hồ sơ Khách hàng (Họ tên, SĐT xác thực, Cơ sở yêu thích, Lịch nhắc)',
  })
  updateMyCustomerProfile(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(UpdateCustomerProfileSchema)) body: UpdateCustomerProfileInput,
  ) {
    return this.customerProfileService.updateMyProfile(user.userId, body);
  }

  @ApiBearerAuth()
  @Post('customers/me/addresses')
  @ApiOperation({ summary: 'Thêm địa chỉ giao hàng mới vào Sổ địa chỉ khách hàng' })
  addCustomerAddress(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(UpsertCustomerAddressSchema)) body: UpsertCustomerAddressInput,
  ) {
    return this.customerProfileService.addSavedAddress(user.userId, body);
  }

  @ApiBearerAuth()
  @Patch('customers/me/addresses/:addressId')
  @ApiOperation({ summary: 'Cập nhật hoặc đặt mặc định địa chỉ giao hàng đã lưu' })
  updateCustomerAddress(
    @CurrentUser() user: RequestUser,
    @Param('addressId') addressId: string,
    @Body(new ZodValidationPipe(UpsertCustomerAddressSchema)) body: UpsertCustomerAddressInput,
  ) {
    return this.customerProfileService.updateSavedAddress(user.userId, addressId, body);
  }

  @ApiBearerAuth()
  @Delete('customers/me/addresses/:addressId')
  @ApiOperation({ summary: 'Xóa địa chỉ khỏi Sổ địa chỉ khách hàng' })
  deleteCustomerAddress(
    @CurrentUser() user: RequestUser,
    @Param('addressId') addressId: string,
  ) {
    return this.customerProfileService.deleteSavedAddress(user.userId, addressId);
  }

  // --------------------------------------------------------------------------
  // QUẢN LÝ PHÂN QUYỀN TÀI KHOẢN NHÂN SỰ (CHỈ DÀNH RIÊNG CHO CHỦ CHUỖI ADMIN)
  // --------------------------------------------------------------------------

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('auth/staff-accounts')
  @ApiOperation({ summary: '[ADMIN ONLY] Danh sách tài khoản nhân sự & phạm vi chi nhánh toàn chuỗi' })
  listStaffAccounts() {
    return this.authService.listStaffAccounts();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('auth/staff-accounts')
  @ApiOperation({ summary: '[ADMIN ONLY] Cấp tài khoản nhân viên mới (Lễ tân / Groomer / Bác sĩ)' })
  createStaffAccount(
    @CurrentUser() admin: RequestUser,
    @Body(new ZodValidationPipe(CreateStaffAccountSchema)) body: CreateStaffAccountInput,
  ) {
    return this.authService.createStaffAccount(admin.userId, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch('auth/staff-accounts/:staffUserId')
  @ApiOperation({ summary: '[ADMIN ONLY] Khóa/Mở khóa nhân sự hoặc điều chuyển chi nhánh công tác' })
  updateStaffAccount(
    @CurrentUser() admin: RequestUser,
    @Param('staffUserId') staffUserId: string,
    @Body(new ZodValidationPipe(UpdateStaffStatusSchema)) body: UpdateStaffStatusInput,
  ) {
    return this.authService.updateStaffStatusOrBranch(admin.userId, staffUserId, body);
  }
}
