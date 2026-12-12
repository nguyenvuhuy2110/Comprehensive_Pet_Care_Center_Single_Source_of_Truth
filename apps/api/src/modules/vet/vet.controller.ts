import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CreateMedicalRecordInput,
  CreateMedicalRecordSchema,
  CreateVetBookingSchema,
  FIRST_AID_GUIDES_60S,
  LogMedicationDoseSchema,
  PostBoardingDiaryInput,
  PostBoardingDiarySchema,
  RecordVaccinationInput,
  RecordVaccinationSchema,
  RemoteCageTreatSchema,
  SosAlertStatus,
  SubmitFollowUpReplySchema,
  TriggerSosAlertInput,
  TriggerSosAlertSchema,
  UserRole,
  VetReviewFollowUpSchema,
} from '@pawfect/shared';
import { z } from 'zod';
import { CurrentUser, Public, RequestUser, Roles } from '../../common/auth/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PetHotelService } from './pet-hotel.service';
import { VetClinicService } from './vet-clinic.service';

@ApiTags('Vet Clinic, Family Meds, 30s Triage, SOS & Pet Hotel')
@Controller('vet')
export class VetController {
  constructor(
    private readonly vetService: VetClinicService,
    private readonly hotelService: PetHotelService,
  ) {}

  @Public()
  @Get('first-aid-60s')
  @ApiOperation({ summary: 'Cẩm nang sơ cứu khẩn cấp 60 giây (hóc xương, socola/bả, sốc nhiệt, co giật)' })
  getFirstAidGuides() {
    return FIRST_AID_GUIDES_60S;
  }

  @Public()
  @Get('triage-flows')
  @ApiOperation({ summary: 'Danh sách bài trắc nghiệm 30s "Đọc vị triệu chứng lúc nửa đêm"' })
  listTriageFlows() {
    return this.vetService.listSymptomTriageFlows();
  }

  @Public()
  @Post('triage-evaluate')
  @ApiOperation({ summary: 'Chấm điểm triệu chứng 30s -> Trả kết quả Đèn Xanh / Vàng / Đỏ' })
  evaluateTriage(
    @Body(
      new ZodValidationPipe(
        z.object({
          code: z.string().min(2),
          selectedScores: z.array(z.number()),
        }),
      ),
    )
    body: { code: string; selectedScores: number[] },
  ) {
    return this.vetService.evaluateTriageFlow(body.code, body.selectedScores);
  }

  @ApiBearerAuth()
  @Post('appointments')
  @ApiOperation({ summary: 'Đặt lịch khám bệnh / tiêm chủng Thú y' })
  bookVet(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(CreateVetBookingSchema))
    body: { branchId: string; petId: string; scheduledAt: string; symptomNote: string },
  ) {
    return this.vetService.bookVetAppointment(user, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.VET, UserRole.ADMIN)
  @Post('medical-records')
  @ApiOperation({
    summary:
      'Bác sĩ lưu Bệnh án + Kê đơn nhắc giờ đồng bộ gia đình + Gắn hạt y tế + Tự tạo phiếu hỏi thăm 3 ngày',
  })
  createMedicalRecord(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(CreateMedicalRecordSchema)) body: CreateMedicalRecordInput,
  ) {
    return this.vetService.createMedicalRecord(user, body);
  }

  @ApiBearerAuth()
  @Get('pets/:petId/health-dossier')
  @ApiOperation({
    summary: 'Hồ sơ sức khỏe toàn diện: Bệnh án, Đơn thuốc hôm nay, Sổ tiêm & Phác đồ theo độ tuổi',
  })
  getHealthDossier(@CurrentUser() user: RequestUser, @Param('petId') petId: string) {
    return this.vetService.getPetHealthDossier(user, petId);
  }

  @ApiBearerAuth()
  @Post('prescriptions/items/:itemId/doses')
  @ApiOperation({
    summary: 'Tick hoàn thành cữ uống thuốc (Đồng bộ thời gian thực cả gia đình, chống cho uống trùng 2 lần)',
  })
  logDose(
    @CurrentUser() user: RequestUser,
    @Param('itemId') itemId: string,
    @Body(new ZodValidationPipe(LogMedicationDoseSchema))
    body: { scheduledDate: string; scheduledTime: string; note?: string },
  ) {
    return this.vetService.logMedicationDose(user, itemId, body);
  }

  @ApiBearerAuth()
  @Post('follow-ups/:id/reply')
  @ApiOperation({ summary: 'Chủ nuôi gửi phản hồi & ảnh vết thương sau 3 ngày điều trị' })
  replyFollowUp(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(SubmitFollowUpReplySchema))
    body: { ownerReplyNote: string; ownerPhotoUrls: string[] },
  ) {
    return this.vetService.replyFollowUpCheck(user, id, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.VET, UserRole.ADMIN)
  @Patch('follow-ups/:id/vet-feedback')
  @ApiOperation({ summary: 'Bác sĩ nhắn phản hồi sau khi xem ảnh tiến triển 3 ngày của bé' })
  vetFeedback(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(VetReviewFollowUpSchema)) body: { vetFeedbackNote: string },
  ) {
    return this.vetService.vetReviewFollowUp(user, id, body.vetFeedbackNote);
  }

  @ApiBearerAuth()
  @Post('vaccinations')
  @ApiOperation({
    summary: 'Ghi nhận mũi tiêm chủng (+30 Paw Coins & Mở khóa huy hiệu Dũng Sĩ Tiêm Phòng)',
  })
  recordVaccine(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(RecordVaccinationSchema)) body: RecordVaccinationInput,
  ) {
    return this.vetService.recordVaccination(user, body);
  }

  // --------------------------------------------------------------------------
  // EMERGENCY SOS ENDPOINTS
  // --------------------------------------------------------------------------

  @ApiBearerAuth()
  @Post('sos')
  @ApiOperation({
    summary: 'Bấm nút Cấp cứu SOS -> Phát còi báo động tới cơ sở gần nhất kèm cảnh báo dị ứng của bé',
  })
  triggerSos(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(TriggerSosAlertSchema)) body: TriggerSosAlertInput,
  ) {
    return this.vetService.triggerSosAlert(user, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.VET, UserRole.RECEPTIONIST, UserRole.ADMIN)
  @Get('sos')
  @ApiOperation({ summary: 'Danh sách ca cấp cứu SOS đang trên đường tới phòng khám' })
  listSos(@Query('branchId') branchId?: string) {
    return this.vetService.listSosAlerts(branchId);
  }

  @ApiBearerAuth()
  @Roles(UserRole.VET, UserRole.RECEPTIONIST, UserRole.ADMIN)
  @Patch('sos/:id/status')
  @ApiOperation({ summary: 'Xác nhận đã chuẩn bị sẵn phòng cấp cứu đón bé SOS' })
  updateSos(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(
      new ZodValidationPipe(
        z.object({
          status: z.nativeEnum(SosAlertStatus),
        }),
      ),
    )
    body: { status: SosAlertStatus },
  ) {
    return this.vetService.acknowledgeOrUpdateSos(user, id, body.status);
  }

  // --------------------------------------------------------------------------
  // PET HOTEL BOARDING DIARY & REMOTE CAGE TREATS
  // --------------------------------------------------------------------------

  @ApiBearerAuth()
  @Get('hotel/sessions')
  @ApiOperation({ summary: 'Danh sách các bé đang lưu chuồng Pet Hotel & Nhật ký video hàng ngày' })
  listBoarding(@CurrentUser() user: RequestUser, @Query('branchId') branchId?: string) {
    return this.hotelService.listBoardingSessions(user, branchId);
  }

  @ApiBearerAuth()
  @Roles(UserRole.GROOMER, UserRole.RECEPTIONIST, UserRole.VET, UserRole.ADMIN)
  @Post('hotel/:appointmentId/diary')
  @ApiOperation({ summary: 'Nhân viên đăng Story Nhật ký ăn/ngủ/vệ sinh hàng ngày cho bé lưu chuồng' })
  postDiary(
    @CurrentUser() user: RequestUser,
    @Param('appointmentId') appointmentId: string,
    @Body(new ZodValidationPipe(PostBoardingDiarySchema)) body: PostBoardingDiaryInput,
  ) {
    return this.hotelService.postDailyDiary(user, appointmentId, body);
  }

  @ApiBearerAuth()
  @Post('hotel/:appointmentId/remote-treat')
  @ApiOperation({ summary: 'Chủ ở xa bấm thưởng nóng Súp CIAO / Đồ chơi phục vụ ngay tại chuồng cho bé' })
  sendRemoteTreat(
    @CurrentUser() user: RequestUser,
    @Param('appointmentId') appointmentId: string,
    @Body(new ZodValidationPipe(RemoteCageTreatSchema))
    body: { treatName: string; priceVnd: number; lovingMessage?: string },
  ) {
    return this.hotelService.sendRemoteTreatToCage(user, appointmentId, body);
  }
}
