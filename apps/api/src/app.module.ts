import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { MediaModule } from './common/media/media.module';
import { PrismaModule } from './common/prisma/prisma.module';
import { SchedulerModule } from './common/scheduler/scheduler.module';
import { AuthModule } from './modules/auth/auth.module';
import { BranchesModule } from './modules/branches/branches.module';
import { HealthModule } from './modules/health/health.module';
import { PetsModule } from './modules/pets/pets.module';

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
    BranchesModule,
    PetsModule,
    HealthModule,
  ],
})
export class AppModule {}
