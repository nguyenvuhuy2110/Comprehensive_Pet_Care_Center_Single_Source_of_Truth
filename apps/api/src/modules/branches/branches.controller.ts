import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UpsertBranchInput, UpsertBranchSchema, UserRole } from '@pawfect/shared';
import { CurrentUser, Public, RequestUser, Roles } from '../../common/auth/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { BranchesService } from './branches.service';

@ApiTags('Branches & Staff (Đa Chi Nhánh & Nhân Sự)')
@Controller('branches')
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Danh sách cơ sở / chi nhánh của chuỗi Pawfect Care' })
  list(@Query('includeInactive') includeInactive?: string) {
    return this.branchesService.listBranches(includeInactive === 'true');
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN, UserRole.RECEPTIONIST)
  @Get('staff/all')
  @ApiOperation({ summary: 'Danh sách toàn bộ đội ngũ nhân sự (Lễ tân, Groomer, Bác sĩ, Admin)' })
  listStaff() {
    return this.branchesService.listAllStaff();
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết chi nhánh & đội ngũ Groomer / Bác sĩ tại cơ sở' })
  detail(@Param('id') id: string) {
    return this.branchesService.getBranchDetail(id);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Thêm cơ sở / chi nhánh mới (Chỉ Chủ chuỗi Admin)' })
  create(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(UpsertBranchSchema)) body: UpsertBranchInput,
  ) {
    return this.branchesService.createBranch(user.userId, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật cấu hình giờ làm việc, số bồn tắm, bàn cắt của chi nhánh' })
  update(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpsertBranchSchema.partial())) body: Partial<UpsertBranchInput>,
  ) {
    return this.branchesService.updateBranch(user.userId, id, body);
  }
}
