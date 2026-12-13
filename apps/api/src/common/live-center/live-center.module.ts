import { Global, Module } from '@nestjs/common';
import { LiveCenterController } from './live-center.controller';
import { LiveCenterStoreService } from './live-center.store';

@Global()
@Module({
  controllers: [LiveCenterController],
  providers: [LiveCenterStoreService],
  exports: [LiveCenterStoreService],
})
export class LiveCenterModule {}
