import { Module } from '@nestjs/common';
import { LoyaltyCombosService } from './loyalty-combos.service';
import { LoyaltyController } from './loyalty.controller';
import { MemoriesBirthdayService } from './memories-birthday.service';

@Module({
  controllers: [LoyaltyController],
  providers: [LoyaltyCombosService, MemoriesBirthdayService],
  exports: [LoyaltyCombosService, MemoriesBirthdayService],
})
export class LoyaltyModule {}
