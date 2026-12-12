import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ChangePasswordSchema,
  LoginInput,
  LoginSchema,
  RefreshTokenSchema,
  RegisterCustomerInput,
  RegisterCustomerSchema,
} from '@pawfect/shared';
import { CurrentUser, Public, RequestUser } from '../../common/auth/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';

@ApiTags('Auth & RBAC (5 Vai Trò)')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Đăng ký tài khoản Khách hàng mới' })
  register(@Body(new ZodValidationPipe(RegisterCustomerSchema)) body: RegisterCustomerInput) {
    return this.authService.registerCustomer(body);
  }

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Đăng nhập bằng SĐT hoặc Email (Khách hàng & Nhân sự 5 quyền)' })
  login(@Body(new ZodValidationPipe(LoginSchema)) body: LoginInput) {
    return this.authService.login(body);
  }

  @Public()
  @Post('refresh')
  @ApiOperation({ summary: 'Làm mới cặp JWT Access/Refresh Token' })
  refresh(@Body(new ZodValidationPipe(RefreshTokenSchema)) body: { refreshToken: string }) {
    return this.authService.refreshTokens(body.refreshToken);
  }

  @ApiBearerAuth()
  @Post('logout')
  @ApiOperation({ summary: 'Đăng xuất và thu hồi Refresh Token' })
  logout(@CurrentUser() user: RequestUser) {
    return this.authService.logout(user.userId);
  }

  @ApiBearerAuth()
  @Post('change-password')
  @ApiOperation({ summary: 'Đổi mật khẩu tài khoản đang đăng nhập' })
  changePassword(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(ChangePasswordSchema))
    body: { currentPassword: string; newPassword: string },
  ) {
    return this.authService.changePassword(user.userId, body.currentPassword, body.newPassword);
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Lấy hồ sơ người dùng hiện tại, hạng thẻ & số dư Paw Coins' })
  me(@CurrentUser() user: RequestUser) {
    return this.authService.getMe(user.userId);
  }
}
