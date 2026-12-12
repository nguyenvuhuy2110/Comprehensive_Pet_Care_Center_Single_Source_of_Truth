import { Module } from '@nestjs/common';
import { PetHotelService } from './pet-hotel.service';
import { VetClinicService } from './vet-clinic.service';
import { VetSosGateway } from './vet-sos.gateway';
import { VetController } from './vet.controller';

@Module({
  controllers: [VetController],
  providers: [VetClinicService, PetHotelService, VetSosGateway],
  exports: [VetClinicService, PetHotelService, VetSosGateway],
})
export class VetModule {}
