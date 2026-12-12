import { Module } from '@nestjs/common';
import { ShopInventoryService } from './shop-inventory.service';
import { ShopOrdersService } from './shop-orders.service';
import { ShopController } from './shop.controller';

@Module({
  controllers: [ShopController],
  providers: [ShopInventoryService, ShopOrdersService],
  exports: [ShopInventoryService, ShopOrdersService],
})
export class ShopModule {}
