import { Module } from '@nestjs/common';
import { PetsController } from './pets.controller';
import { PetsService } from './pets.service';
import { PublicPetTagController } from './public-pet-tag.controller';

@Module({
  controllers: [PetsController, PublicPetTagController],
  providers: [PetsService],
  exports: [PetsService],
})
export class PetsModule {}
