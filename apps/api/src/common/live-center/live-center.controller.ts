import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Sse,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  OrderFulfillmentType,
  OrderStatus,
  PetSpecies,
  PreCheckFlag,
  SosAlertStatus,
  SpaStage,
  UserRole,
} from '@pawfect/shared';
import { Observable } from 'rxjs';
import { CurrentUser, Public, RequestUser, Roles } from '../auth/auth.decorators';
import { JwtTokenService } from '../auth/jwt-token.service';
import { LiveCenterStoreService } from './live-center.store';

@ApiTags('Realtime Multi-Branch Hub & Bidirectional Notifications')
@Controller('live')
export class LiveCenterController {
  constructor(
    private readonly liveStore: LiveCenterStoreService,
    private readonly jwtTokens: JwtTokenService,
  ) {}

  @Public()
  @Sse('stream')
  @ApiOperation({
    summary: 'Luồng Server-Sent Events (SSE) đẩy thông báo Realtime tức thì theo Vai trò & Cơ sở',
  })
  streamEvents(@Query('token') token?: string): Observable<{ data: string }> {
    if (!token) {
      throw new UnauthorizedException('Thiếu JWT token cho kết nối Realtime SSE');
    }
    const claims = this.jwtTokens.verifyAccessToken(token);
    const viewer: RequestUser = {
      userId: claims.sub,
      phone: claims.phone,
      role: claims.role,
      branchId: claims.branchId ?? null,
    };
    return this.liveStore.getRealtimeStreamForViewer(viewer);
  }

  @ApiBearerAuth()
  @Get('snapshot')
  @ApiOperation({
    summary:
      'Lấy dữ liệu vận hành thời gian thực đã khóa cứng theo Vai trò & Chi nhánh (Admin được lọc Toàn chuỗi hoặc từng cơ sở)',
  })
  getSnapshot(
    @CurrentUser() viewer: RequestUser,
    @Query('branchId') branchId?: string,
  ) {
    return this.liveStore.getSnapshotForViewer(viewer, branchId);
  }

  @ApiBearerAuth()
  @Get('wait')
  @ApiOperation({
    summary:
      'Long-polling phản hồi tức thì (<5ms) ngay khi có sự kiện mới từ Khách hàng, Nhân viên cơ sở hoặc Chủ chuỗi Admin',
  })
  waitForChange(
    @CurrentUser() viewer: RequestUser,
    @Query('sinceVersion') sinceVersion?: string,
    @Query('branchId') branchId?: string,
  ) {
    const since = Number(sinceVersion || 0);
    return this.liveStore.waitForVersionChange(since, viewer, branchId);
  }

  @ApiBearerAuth()
  @Post('pets')
  @ApiOperation({ summary: 'Tạo hồ sơ Pet ID mới & đồng bộ Realtime sang Lễ tân cơ sở + Admin' })
  createPet(
    @CurrentUser() viewer: RequestUser,
    @Body()
    body: { name: string; species: PetSpecies; breed: string; weightKg: number },
  ) {
    return this.liveStore.createPetForCustomer(viewer, body);
  }

  @ApiBearerAuth()
  @Patch('pets/:petId')
  @ApiOperation({
    summary: 'Cập nhật cân nặng, dị ứng hoặc ghi chú an toàn nội bộ của thú cưng',
  })
  updatePetHealth(
    @CurrentUser() viewer: RequestUser,
    @Param('petId') petId: string,
    @Body()
    body: {
      weightKg?: number;
      allergenName?: string;
      warningTag?: string;
      internalNote?: string;
    },
  ) {
    return this.liveStore.addPetAllergyOrWeight(viewer, petId, body);
  }

  @ApiBearerAuth()
  @Post('spa/book')
  @ApiOperation({
    summary:
      'Khách hàng đặt lịch Spa mới -> Đẩy thông báo Realtime tới Lễ tân + Groomer đúng cơ sở được chọn & Admin',
  })
  bookSpa(
    @CurrentUser() viewer: RequestUser,
    @Body()
    body: {
      petId: string;
      branchId: string;
      serviceId: string;
      serviceName: string;
      groomingStyleName: string | null;
      slotTimeLabel: string;
      estimatedDurationMin: number;
      originalPriceVnd: number;
      happyHourDiscountVnd: number;
      finalPriceVnd: number;
      groomerName: string;
      payWithComboStamp?: boolean;
    },
  ) {
    return this.liveStore.bookSpaAppointment(viewer, body);
  }

  @ApiBearerAuth()
  @Patch('spa/:appointmentId')
  @ApiOperation({
    summary:
      'Cập nhật tiến trình Spa 1->5, Biên bản Pre-check 30s, Đổi giờ hoặc Cấp Phiếu Bé Ngoan -> Báo Realtime về máy Khách & Admin',
  })
  updateSpaSession(
    @CurrentUser() viewer: RequestUser,
    @Param('appointmentId') appointmentId: string,
    @Body()
    body: {
      stage?: SpaStage;
      scheduledAt?: string;
      preCheckFlags?: PreCheckFlag[];
      preCheckNote?: string;
      referToVet?: boolean;
      customerConfirmedPreCheck?: boolean;
      reportCard?: {
        bathCooperationStars: number;
        dryerBraveryStars: number;
        scentUsed: string;
        groomerSweetNote: string;
        backBladeMm?: string;
        faceTailNote?: string;
      };
    },
  ) {
    return this.liveStore.advanceSpaStageOrPreCheck(viewer, appointmentId, body);
  }

  @ApiBearerAuth()
  @Post('orders')
  @ApiOperation({
    summary:
      'Đặt đơn hàng Pet Shop từ Mobile hoặc bán POS tại quầy -> Báo Realtime cho Lễ tân cơ sở & Admin',
  })
  createOrder(
    @CurrentUser() viewer: RequestUser,
    @Body()
    body: {
      branchId?: string;
      forPetId?: string;
      forPetName?: string;
      fulfillmentType: OrderFulfillmentType;
      items: {
        productId: string;
        productName: string;
        quantity: number;
        unitPriceVnd: number;
      }[];
      discountVnd: number;
      shippingFeeVnd: number;
    },
  ) {
    return this.liveStore.createShopOrPosOrder(viewer, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN, UserRole.RECEPTIONIST)
  @Patch('orders/:orderId/status')
  @ApiOperation({
    summary:
      'Lễ tân gói sẵn đơn ở quầy / thu VietQR / hủy đơn -> Báo Realtime về điện thoại Khách hàng & Admin',
  })
  updateOrderStatus(
    @CurrentUser() viewer: RequestUser,
    @Param('orderId') orderId: string,
    @Body() body: { status: OrderStatus; markPaid?: boolean },
  ) {
    return this.liveStore.updateOrderStatus(viewer, orderId, body.status, body.markPaid);
  }

  @ApiBearerAuth()
  @Post('sos')
  @ApiOperation({
    summary:
      'Khách bấm Còi Cấp Cứu SOS -> Báo động khẩn cấp tới Bác sĩ + Lễ tân cơ sở gần nhất & Admin',
  })
  triggerSos(
    @CurrentUser() viewer: RequestUser,
    @Body()
    body: {
      petId: string;
      branchId?: string;
      emergencyType: string;
      symptomSummary: string;
      etaMinutes?: number;
    },
  ) {
    return this.liveStore.triggerEmergencySos(viewer, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN, UserRole.VET, UserRole.RECEPTIONIST)
  @Patch('sos/:sosId/status')
  @ApiOperation({
    summary: 'Bác sĩ xác nhận mở Phòng Cấp Cứu -> Báo Realtime trấn an về máy Khách hàng',
  })
  acknowledgeSos(
    @CurrentUser() viewer: RequestUser,
    @Param('sosId') sosId: string,
    @Body() body: { status: SosAlertStatus },
  ) {
    return this.liveStore.updateSosStatus(viewer, sosId, body.status);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN, UserRole.VET)
  @Post('medical-records')
  @ApiOperation({
    summary:
      'Bác sĩ lập Bệnh án & Kê đơn thuốc -> Đồng bộ ngay lịch uống thuốc & nhãn Hạt Y Tế sang App Khách hàng',
  })
  createMedicalRecord(
    @CurrentUser() viewer: RequestUser,
    @Body()
    body: {
      petId: string;
      weightAtVisitKg: number;
      temperatureC: number;
      symptoms: string;
      diagnosis: string;
      recommendedProductIds: string[];
      medicineName: string;
      dosageInstruction: string;
    },
  ) {
    return this.liveStore.createMedicalRecord(viewer, body);
  }

  @ApiBearerAuth()
  @Post('medications/tick')
  @ApiOperation({
    summary:
      'Ba/Mẹ tick hoàn thành cữ thuốc -> Khóa chống uống trùng & đồng bộ sang người nhà + Bác sĩ phụ trách',
  })
  tickDose(
    @CurrentUser() viewer: RequestUser,
    @Body() body: { recordId?: string; scheduledTime: string },
  ) {
    return this.liveStore.tickMedicationDose(viewer, body.recordId, body.scheduledTime);
  }

  @ApiBearerAuth()
  @Post('follow-up/reply')
  @ApiOperation({
    summary: 'Trao đổi 2 chiều tình trạng tái khám sau 3 ngày giữa Chủ nuôi và Bác sĩ',
  })
  replyFollowUp(
    @CurrentUser() viewer: RequestUser,
    @Body() body: { followUpId?: string; note: string },
  ) {
    return this.liveStore.replyFollowUp(viewer, body.followUpId, body.note);
  }

  @ApiBearerAuth()
  @Post('hotel/update')
  @ApiOperation({
    summary: 'Cập nhật nhật ký lưu chuồng Pet Hotel hoặc Khách đặt thêm súp thưởng từ xa',
  })
  updateHotel(
    @CurrentUser() viewer: RequestUser,
    @Body()
    body: {
      appointmentId?: string;
      treatName?: string;
      priceVnd?: number;
      appetiteStatus?: string;
      pottyStatus?: string;
      moodStatus?: string;
      staffCaption?: string;
    },
  ) {
    return this.liveStore.sendRemoteHotelTreatOrDiary(viewer, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('admin/broadcast')
  @ApiOperation({
    summary: '[ADMIN ONLY] Chủ chuỗi gửi thông báo ưu đãi / chăm sóc trực tiếp về App Khách hàng',
  })
  broadcastPromo(
    @CurrentUser() viewer: RequestUser,
    @Body() body: { targetCustomerId?: string; title: string; body: string },
  ) {
    return this.liveStore.sendAdminPromoBroadcast(viewer, body);
  }

  @ApiBearerAuth()
  @Patch('notifications/read')
  @ApiOperation({ summary: 'Đánh dấu đã đọc 1 hoặc toàn bộ thông báo của người dùng hiện tại' })
  markRead(
    @CurrentUser() viewer: RequestUser,
    @Body() body: { notificationId?: string },
  ) {
    this.liveStore.markNotificationRead(viewer, body.notificationId);
    return { ok: true };
  }
}
