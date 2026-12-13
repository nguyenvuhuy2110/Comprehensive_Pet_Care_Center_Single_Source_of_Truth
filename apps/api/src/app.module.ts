import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { LiveCenterModule } from './common/live-center/live-center.module';
import { MediaModule } from './common/media/media.module';
import { PrismaModule } from './common/prisma/prisma.module';
import { SchedulerModule } from './common/scheduler/scheduler.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AuthModule } from './modules/auth/auth.module';
import { BranchesModule } from './modules/branches/branches.module';
import { HealthModule } from './modules/health/health.module';
import { LoyaltyModule } from './modules/loyalty/loyalty.module';
import { PetsModule } from './modules/pets/pets.module';
import { ShopModule } from './modules/shop/shop.module';
import { SpaModule } from './modules/spa/spa.module';
import { VetModule } from './modules/vet/vet.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    ScheduleModule.forRoot(),
    PrismaModule,
    MediaModule,
    SchedulerModule,
    AuthModule,
    LiveCenterModule,
    BranchesModule,
    PetsModule,
    SpaModule,
    VetModule,
    ShopModule,
    LoyaltyModule,
    AnalyticsModule,
    HealthModule,
  ],
})
export class AppModule {}
