import { Body, Controller, Get, Header, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AnalyticsQueryInput,
  AnalyticsQuerySchema,
  CreateServiceReviewInput,
  CreateServiceReviewSchema,
  UserRole,
} from '@pawfect/shared';
import { CurrentUser, Public, RequestUser, Roles } from '../../common/auth/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AnalyticsService } from './analytics.service';
import { ReviewsNotificationsService } from './reviews-notifications.service';

@ApiTags('Executive Analytics, Staff KPI, Service Reviews & Notification Center')
@Controller('analytics')
export class AnalyticsController {
  constructor(
    private readonly analyticsService: AnalyticsService,
    private readonly reviewsNotificationsService: ReviewsNotificationsService,
  ) {}

  // ==========================================================================
  // EXECUTIVE DASHBOARD & CSV REPORT EXPORT (ADMIN ONLY)
  // ==========================================================================

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('executive-dashboard')
  @ApiOperation({
    summary:
      'Bức tranh quản trị toàn chuỗi: Doanh thu 3 trụ cột, Dòng tiền Sổ tắm Combo, Lấp đầy Spa, KPI Thợ/Bác sĩ & Cảnh báo Churn Risk',
  })
  getExecutiveDashboard(
    @Query(new ZodValidationPipe(AnalyticsQuerySchema)) query: AnalyticsQueryInput,
  ) {
    return this.analyticsService.getExecutiveDashboard(query);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('export-csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @ApiOperation({
    summary: 'Xuất báo cáo quản trị chuỗi ra chuẩn CSV/Excel (UTF-8 BOM tiếng Việt)',
  })
  exportExecutiveCsv(
    @Query(new ZodValidationPipe(AnalyticsQuerySchema)) query: AnalyticsQueryInput,
  ) {
    return this.analyticsService.exportExecutiveReportCsv(query);
  }

  // ==========================================================================
  // STAFF STAR RATINGS & SERVICE REVIEWS (RULE 4.1.4)
  // ==========================================================================

  @Public()
  @Get('reviews')
  @ApiOperation({
    summary: 'Danh sách đánh giá sao & nhận xét thực tế từ khách hàng cho Groomer & Bác sĩ',
  })
  listReviews(
    @Query('branchId') branchId?: string,
    @Query('staffProfileId') staffProfileId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.reviewsNotificationsService.listReviews({
      branchId: branchId || undefined,
      staffProfileId: staffProfileId || undefined,
      limit: limit ? Number(limit) : 30,
    });
  }

  @ApiBearerAuth()
  @Get('reviews/my-appointments')
  @ApiOperation({
    summary: 'Danh sách các buổi Spa / Khám bệnh đã hoàn tất của gia đình để chấm sao đánh giá',
  })
  listMyReviewableAppointments(@CurrentUser() user: RequestUser) {
    return this.reviewsNotificationsService.listCustomerReviewableAppointments(user);
  }

  @ApiBearerAuth()
  @Post('reviews')
  @ApiOperation({
    summary:
      'Khách gửi đánh giá 1–5 sao & nhận xét cho Groomer/Bác sĩ (1 lần/lịch hẹn COMPLETED + Tặng 5 Paw Coins)',
  })
  createServiceReview(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(CreateServiceReviewSchema)) body: CreateServiceReviewInput,
  ) {
    return this.reviewsNotificationsService.createServiceReview(user, body);
  }

  // ==========================================================================
  // UNIFIED NOTIFICATION CENTER (MOBILE & WEB)
  // ==========================================================================

  @ApiBearerAuth()
  @Get('notifications')
  @ApiOperation({
    summary:
      'Trung tâm Thông báo hợp nhất: Tiến trình Spa, Giờ uống thuốc, Lịch tiêm, Smart Pantry sắp hết hạt & Hộp quà sinh nhật',
  })
  getNotificationCenter(@CurrentUser() user: RequestUser) {
    return this.reviewsNotificationsService.getNotificationCenter(user);
  }

  @ApiBearerAuth()
  @Patch('notifications/read-all')
  @ApiOperation({ summary: 'Đánh dấu đã đọc toàn bộ thông báo' })
  markAllNotificationsRead(@CurrentUser() user: RequestUser) {
    return this.reviewsNotificationsService.markAllNotificationsRead(user);
  }

  @ApiBearerAuth()
  @Patch('notifications/:id/read')
  @ApiOperation({ summary: 'Đánh dấu đã đọc 1 thông báo' })
  markNotificationRead(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.reviewsNotificationsService.markNotificationRead(user, id);
  }
}
