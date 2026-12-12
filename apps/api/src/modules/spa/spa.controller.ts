import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AdvanceSpaStageInput,
  AdvanceSpaStageSchema,
  CancelBookingSchema,
  CreateSpaBookingInput,
  CreateSpaBookingSchema,
  IssueSpaReportCardInput,
  IssueSpaReportCardSchema,
  RescheduleBookingSchema,
  SaveGroomingFormulaInput,
  SaveGroomingFormulaSchema,
  SubmitSpaPreCheckInput,
  SubmitSpaPreCheckSchema,
  UserRole,
} from '@pawfect/shared';
import { CurrentUser, Public, RequestUser, Roles } from '../../common/auth/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { SpaCatalogService } from './spa-catalog.service';
import { SpaOperationsService } from './spa-operations.service';

@ApiTags('Spa & Grooming (Bảng Giá Cân Nặng, Lookbook, Live 5 Bước & Phiếu Bé Ngoan)')
@Controller('spa')
export class SpaController {
  constructor(
    private readonly catalogService: SpaCatalogService,
    private readonly opsService: SpaOperationsService,
  ) {}

  @Public()
  @Get('services')
  @ApiOperation({
    summary: 'Danh sách dịch vụ Spa & Bảng giá 5 mức cân nặng theo Loài & Độ dài lông',
  })
  listServices() {
    return this.catalogService.listSpaServices();
  }

  @Public()
  @Get('lookbook')
  @ApiOperation({ summary: 'Thư viện mẫu lông Lookbook theo loài (Teddy Bear, Corgi, Lion Cut...)' })
  listLookbook(@Query('species') species?: string) {
    return this.catalogService.listLookbookStyles(species);
  }

  @Public()
  @Get('groomers')
  @ApiOperation({ summary: 'Danh sách chuyên viên Master Groomer tại chi nhánh' })
  listGroomers(@Query('branchId') branchId: string) {
    return this.catalogService.listBranchGroomers(branchId);
  }

  @ApiBearerAuth()
  @Get('quote-slots')
  @ApiOperation({
    summary:
      'Báo giá tự động cho bé & Tìm khung giờ trống theo công suất bồn tắm, ca nghỉ thợ & Happy Hour',
  })
  quoteAndSlots(
    @Query('branchId') branchId: string,
    @Query('petId') petId: string,
    @Query('serviceId') serviceId: string,
    @Query('date') date: string,
  ) {
    return this.catalogService.quoteAndFindAvailableSlots({
      branchId,
      petId,
      serviceId,
      dateStr: date,
    });
  }

  @ApiBearerAuth()
  @Post('appointments')
  @ApiOperation({ summary: 'Đặt lịch Spa thông minh (tự tính thời lượng & áp dụng Happy Hour)' })
  createBooking(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(CreateSpaBookingSchema)) body: CreateSpaBookingInput,
  ) {
    return this.opsService.createSpaBooking(user, body);
  }

  @ApiBearerAuth()
  @Get('appointments')
  @ApiOperation({
    summary: 'Danh sách lịch hẹn Spa (Calendar Lễ tân / Kanban Phòng Spa / Lịch của Khách hàng)',
  })
  listAppointments(
    @CurrentUser() user: RequestUser,
    @Query('branchId') branchId?: string,
    @Query('date') date?: string,
    @Query('status') status?: string,
    @Query('assignedStaffUserId') assignedStaffUserId?: string,
  ) {
    return this.opsService.listSpaAppointments(user, {
      branchId,
      date,
      status,
      assignedStaffUserId,
    });
  }

  @ApiBearerAuth()
  @Get('appointments/:id')
  @ApiOperation({ summary: 'Chi tiết tiến trình 5 bước dấu chân Live Spa, Pre-check & Phiếu Bé Ngoan' })
  detail(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.opsService.getAppointmentDetail(user, id);
  }

  @ApiBearerAuth()
  @Patch('appointments/:id/reschedule')
  @ApiOperation({
    summary: 'Đổi khung giờ hoặc phân công Groomer (Khách tự đổi miễn phí trước >= 2 tiếng)',
  })
  reschedule(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(RescheduleBookingSchema))
    body: { scheduledAt: string; assignedStaffUserId?: string | null },
  ) {
    return this.opsService.rescheduleBooking(
      user,
      id,
      body.scheduledAt,
      body.assignedStaffUserId,
    );
  }

  @ApiBearerAuth()
  @Post('appointments/:id/cancel')
  @ApiOperation({
    summary: 'Hủy lịch hẹn Spa & tự động hoàn trả lượt Sổ tắm Combo nếu đã trừ',
  })
  cancel(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(CancelBookingSchema)) body: { reason: string },
  ) {
    return this.opsService.cancelBooking(user, id, body.reason);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.GROOMER)
  @Post('appointments/:id/pre-check')
  @ApiOperation({
    summary: 'Lập Biên bản kiểm tra da/lông 30 giây trước tắm & Đề xuất chuyển khám Bác sĩ nhanh',
  })
  submitPreCheck(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(SubmitSpaPreCheckSchema)) body: SubmitSpaPreCheckInput,
  ) {
    return this.opsService.submitPreCheck(user, id, body);
  }

  @ApiBearerAuth()
  @Post('appointments/:id/pre-check/confirm')
  @ApiOperation({ summary: 'Khách hàng xác nhận 1 chạm Biên bản kiểm tra trước tắm trên App' })
  confirmPreCheck(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.opsService.confirmPreCheck(user, id);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.GROOMER)
  @Post('appointments/:id/stage')
  @ApiOperation({
    summary: 'Chuyển bước tiến trình Live Spa (1 -> 5 dấu chân) & Tải ảnh Before/After Realtime',
  })
  advanceStage(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(AdvanceSpaStageSchema)) body: AdvanceSpaStageInput,
  ) {
    return this.opsService.advanceSpaStage(user, id, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN, UserRole.GROOMER)
  @Put('pets/:petId/formula')
  @ApiOperation({ summary: 'Lưu Công thức cắt riêng của bé cho mọi chi nhánh ở lần kế tiếp' })
  saveFormula(
    @CurrentUser() user: RequestUser,
    @Param('petId') petId: string,
    @Body(new ZodValidationPipe(SaveGroomingFormulaSchema)) body: SaveGroomingFormulaInput,
  ) {
    return this.opsService.savePetGroomingFormula(user, petId, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.GROOMER)
  @Post('appointments/:id/report-card')
  @ApiOperation({
    summary: 'Phát hành "Phiếu Bé Ngoan Đi Spa" 5 giây + Tự động cộng Paw Coins cho chủ nuôi',
  })
  issueReportCard(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(IssueSpaReportCardSchema)) body: IssueSpaReportCardInput,
  ) {
    return this.opsService.issueSpaReportCard(user, id, body);
  }

  @ApiBearerAuth()
  @Post('appointments/:id/report-card/share')
  @ApiOperation({
    summary: 'Thưởng +15 Paw Coins khi khách chia sẻ ảnh Before/After & Phiếu Bé Ngoan lên MXH',
  })
  shareReportCard(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.opsService.rewardSocialShareReportCard(user, id);
  }
}
