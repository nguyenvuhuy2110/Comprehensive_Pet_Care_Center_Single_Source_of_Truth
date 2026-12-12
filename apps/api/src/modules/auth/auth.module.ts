import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthRateLimiterService } from '../../common/auth/auth-rate-limiter.service';
import { JwtAuthGuard, RolesGuard } from '../../common/auth/auth.guards';
import { JwtTokenService } from '../../common/auth/jwt-token.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CustomerProfileService } from './customer-profile.service';

@Global()
@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    CustomerProfileService,
    AuthRateLimiterService,
    JwtTokenService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
  exports: [AuthService, CustomerProfileService, AuthRateLimiterService, JwtTokenService],
})
export class AuthModule {}
