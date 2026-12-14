import { Global, Module } from '@nestjs/common';
import { LiveCenterController } from './live-center.controller';
import { LiveCenterStoreService } from './live-center.store';
import { LiveModulesAdapterService } from './live-modules-adapter.service';

@Global()
@Module({
  controllers: [LiveCenterController],
  providers: [LiveCenterStoreService, LiveModulesAdapterService],
  exports: [LiveCenterStoreService, LiveModulesAdapterService],
})
export class LiveCenterModule {}
