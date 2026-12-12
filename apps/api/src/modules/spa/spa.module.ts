import { Module } from '@nestjs/common';
import { SpaCatalogService } from './spa-catalog.service';
import { SpaOperationsService } from './spa-operations.service';
import { SpaTrackerGateway } from './spa-tracker.gateway';
import { SpaController } from './spa.controller';

@Module({
  controllers: [SpaController],
  providers: [SpaCatalogService, SpaOperationsService, SpaTrackerGateway],
  exports: [SpaCatalogService, SpaOperationsService, SpaTrackerGateway],
})
export class SpaModule {}
