import { Module } from '@nestjs/common';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { ReviewsNotificationsService } from './reviews-notifications.service';

@Module({
  controllers: [AnalyticsController],
  providers: [AnalyticsService, ReviewsNotificationsService],
  exports: [AnalyticsService, ReviewsNotificationsService],
})
export class AnalyticsModule {}
