import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AcceptCoOwnerInviteSchema,
  AddPetAllergySchema,
  AddPetWeightSchema,
  AllergyCategory,
  AllergySeverity,
  CreatePetInternalNoteSchema,
  CreatePetProfileInput,
  CreatePetProfileSchema,
  InviteCoOwnerSchema,
  UpdatePetProfileSchema,
  UserRole,
} from '@pawfect/shared';
import { CurrentUser, RequestUser, Roles } from '../../common/auth/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PetsService } from './pets.service';

@ApiTags('Pets, Family Co-Parenting & Internal Safety Notes')
@ApiBearerAuth()
@Controller('pets')
export class PetsController {
  constructor(private readonly petsService: PetsService) {}

  @Get()
  @ApiOperation({
    summary:
      'Danh sách hồ sơ thú cưng (Khách thấy bé của mình/gia đình; Nhân viên tìm kiếm toàn chuỗi kèm Ghi chú nội bộ)',
  })
  list(@CurrentUser() user: RequestUser, @Query('search') search?: string) {
    return this.petsService.listPets(user, search);
  }

  @Post()
  @ApiOperation({ summary: 'Tạo Thẻ Căn Cước Thú Cưng (Pet ID) mới & tự sinh mã Vòng cổ QR' })
  create(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(CreatePetProfileSchema)) body: CreatePetProfileInput,
  ) {
    return this.petsService.createPet(user, body);
  }

  @Post('co-owners/accept')
  @ApiOperation({ summary: 'Nhập mã mời gia đình để tham gia chế độ "Ba Mẹ Cùng Chăm"' })
  acceptInvite(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(AcceptCoOwnerInviteSchema)) body: { inviteCode: string },
  ) {
    return this.petsService.acceptCoOwnerInvite(user, body.inviteCode);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Xem chi tiết hồ sơ Pet ID, cân nặng, dị ứng & huy hiệu' })
  detail(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.petsService.getPetById(user, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật hồ sơ bé cưng, tính cách hoặc đổi khung Avatar Dũng sĩ' })
  update(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdatePetProfileSchema)) body: Record<string, unknown>,
  ) {
    return this.petsService.updatePet(user, id, body);
  }

  @Post(':id/weights')
  @ApiOperation({ summary: 'Ghi nhận cân nặng mới vào biểu đồ tăng trưởng của bé' })
  addWeight(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(AddPetWeightSchema)) body: { weightKg: number; note?: string },
  ) {
    return this.petsService.addWeightLog(user, id, body.weightKg, body.note);
  }

  @Post(':id/allergies')
  @ApiOperation({ summary: 'Khai báo dị ứng thức ăn / thuốc / sữa tắm cho bé' })
  addAllergy(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(AddPetAllergySchema))
    body: {
      category: AllergyCategory;
      allergenName: string;
      severity: AllergySeverity;
      reactionNote?: string;
    },
  ) {
    return this.petsService.addAllergy(user, id, body);
  }

  @Delete(':id/allergies/:allergyId')
  @ApiOperation({ summary: 'Xóa một mục dị ứng khỏi hồ sơ bé' })
  removeAllergy(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Param('allergyId') allergyId: string,
  ) {
    return this.petsService.removeAllergy(user, id, allergyId);
  }

  @Post(':id/co-owners/invite')
  @ApiOperation({ summary: 'Tạo mã mời người thân ("Ba Mẹ Cùng Chăm")' })
  inviteCoOwner(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(InviteCoOwnerSchema)) body: { relationLabel: string },
  ) {
    return this.petsService.createCoOwnerInvite(user, id, body.relationLabel);
  }

  @Roles(UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.GROOMER, UserRole.VET)
  @Post(':id/internal-notes')
  @ApiOperation({
    summary: 'Thêm Ghi chú an toàn nội bộ bảo vệ nhân viên (Ẩn hoàn toàn với khách hàng)',
  })
  addInternalNote(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(CreatePetInternalNoteSchema))
    body: { warningTag: string; content: string; isPinned: boolean },
  ) {
    return this.petsService.addInternalNote(user, id, body);
  }
}
