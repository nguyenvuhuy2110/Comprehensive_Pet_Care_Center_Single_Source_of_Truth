import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReportFoundPetGpsSchema } from '@pawfect/shared';
import { Public } from '../../common/auth/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PetsService } from './pets.service';

@ApiTags('Public Smart Pet QR Collar (Quét Vòng Cổ Chống Lạc)')
@Controller('public/pet-tag')
export class PublicPetTagController {
  constructor(private readonly petsService: PetsService) {}

  @Public()
  @Get(':code')
  @ApiOperation({
    summary:
      'Quét mã QR trên vòng cổ thú cưng bị lạc (Hiện thông tin y tế khẩn & SĐT gia đình, ẩn địa chỉ nhà)',
  })
  scanQrTag(@Param('code') code: string) {
    return this.petsService.getPublicPetTag(code);
  }

  @Public()
  @Post(':code/report-location')
  @ApiOperation({
    summary: 'Người nhặt được gửi vị trí định vị GPS & SĐT báo tin khẩn cho toàn bộ gia đình chủ nuôi',
  })
  reportFoundLocation(
    @Param('code') code: string,
    @Body(new ZodValidationPipe(ReportFoundPetGpsSchema))
    body: {
      finderName?: string;
      finderPhone: string;
      latitude?: number | null;
      longitude?: number | null;
      message?: string;
    },
  ) {
    return this.petsService.reportFoundPetLocation(code, body);
  }
}
