import { Module } from '@nestjs/common';
import { CareSchedulerService } from './care-scheduler.service';

@Module({
  providers: [CareSchedulerService],
  exports: [CareSchedulerService],
})
export class SchedulerModule {}
