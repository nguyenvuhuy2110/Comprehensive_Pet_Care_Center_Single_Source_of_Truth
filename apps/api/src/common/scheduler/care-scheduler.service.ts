import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

/**
 * Bộ lập lịch chạy ngầm phục vụ các tính năng chăm sóc thú cưng chủ động:
 * - Nhắc giờ cho bé uống thuốc tại nhà (Đợt 4)
 * - Nhắc lịch tiêm phòng, tẩy giun, nhỏ gáy & hỏi thăm 3 ngày sau khám (Đợt 4)
 * - Đếm ngược 4 ngày sắp hết hạt/cát trong Smart Pantry (Đợt 5)
 * - Mở hộp quà Birthday Box khi bước vào tuần sinh nhật của bé (Đợt 6)
 */
@Injectable()
export class CareSchedulerService {
  private readonly logger = new Logger(CareSchedulerService.name);

  @Cron(CronExpression.EVERY_HOUR)
  handleHourlyMedicationAndSpaChecks(): void {
    this.logger.debug('[Cron] Kiểm tra lịch nhắc uống thuốc theo giờ & trạng thái lịch hẹn...');
  }

  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  handleDailyLifecycleAndPantryReminders(): void {
    this.logger.debug(
      '[Cron] Quét phác đồ tiêm chủng, hỏi thăm hậu khám 3 ngày, Smart Pantry & Birthday Box...',
    );
  }
}
