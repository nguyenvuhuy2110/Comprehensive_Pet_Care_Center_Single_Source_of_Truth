import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { MediaModule } from './common/media/media.module';
import { PrismaModule } from './common/prisma/prisma.module';
import { SchedulerModule } from './common/scheduler/scheduler.module';
import { HealthModule } from './modules/health/health.module';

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
    HealthModule,
  ],
})
export class AppModule {}
