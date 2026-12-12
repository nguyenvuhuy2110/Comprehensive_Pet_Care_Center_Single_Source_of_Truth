import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  EquipAvatarBadgeSchema,
  PurchaseComboPassSchema,
  RedeemComboStampQrSchema,
  RedeemPawCoinsRewardSchema,
  UpsertComboPackageInput,
  UpsertComboPackageSchema,
  UpsertHappyHourRuleInput,
  UpsertHappyHourRuleSchema,
  UpsertVoucherInput,
  UpsertVoucherSchema,
  UserRole,
} from '@pawfect/shared';
import { CurrentUser, Public, RequestUser, Roles } from '../../common/auth/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { LoyaltyCombosService } from './loyalty-combos.service';
import { MemoriesBirthdayService } from './memories-birthday.service';

@ApiTags('Loyalty, Paw Stamp Combos, Happy Hour, Birthday Box & Pet Wrapped')
@Controller('loyalty')
export class LoyaltyController {
  constructor(
    private readonly combosService: LoyaltyCombosService,
    private readonly memoriesService: MemoriesBirthdayService,
  ) {}

  @Public()
  @Get('combo-packages')
  @ApiOperation({ summary: 'Danh sách gói Sổ tắm điện tử trả trước (Mua 10 tặng 2...)' })
  listComboPackages() {
    return this.combosService.listComboPackages();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('combo-packages')
  @ApiOperation({ summary: 'Tạo hoặc cập nhật cấu hình Gói Sổ tắm Combo' })
  upsertComboPackage(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(UpsertComboPackageSchema)) body: UpsertComboPackageInput,
  ) {
    return this.combosService.upsertComboPackage(user.userId, body);
  }

  @ApiBearerAuth()
  @Post('combo-passes/purchase')
  @ApiOperation({
    summary: 'Khách mua Sổ tắm điện tử (+Tự mở khóa khung Vương Miện Boss VIP & nâng hạng thẻ)',
  })
  purchasePass(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(PurchaseComboPassSchema))
    body: { comboPackageId: string; petId?: string | null },
  ) {
    return this.combosService.purchaseComboPass(user, body);
  }

  @ApiBearerAuth()
  @Get('combo-passes')
  @ApiOperation({
    summary: 'Danh sách Sổ tắm điện tử của gia đình (Đồng bộ cả Ba & Mẹ đồng sở hữu)',
  })
  listPasses(@CurrentUser() user: RequestUser) {
    return this.combosService.listCustomerComboPasses(user);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.GROOMER)
  @Post('combo-passes/redeem-qr')
  @ApiOperation({
    summary: 'Lễ tân quét mã QR Sổ tắm đóng con dấu chân "CỘP!" khi Check-in (Hỗ trợ cả mã người nhà)',
  })
  redeemQr(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(RedeemComboStampQrSchema))
    body: { passQrCode: string; appointmentId?: string | null; branchId?: string | null },
  ) {
    return this.combosService.redeemComboStampQrAtCheckIn(user, body);
  }

  @Public()
  @Get('happy-hours')
  @ApiOperation({ summary: 'Danh sách quy tắc giảm giá giờ thấp điểm Happy Hour' })
  listHappyHours() {
    return this.combosService.listHappyHourRules();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('happy-hours')
  @ApiOperation({ summary: 'Cấu hình chương trình giảm giá giờ thấp điểm Happy Hour' })
  upsertHappyHour(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(UpsertHappyHourRuleSchema)) body: UpsertHappyHourRuleInput,
  ) {
    return this.combosService.upsertHappyHourRule(user.userId, body);
  }

  @Public()
  @Get('vouchers')
  @ApiOperation({ summary: 'Danh sách Voucher đổi bằng xu xương thưởng Paw Coins' })
  listVouchers() {
    return this.combosService.listVouchers();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('vouchers')
  @ApiOperation({ summary: 'Tạo hoặc cập nhật Voucher khuyến mãi' })
  upsertVoucher(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(UpsertVoucherSchema)) body: UpsertVoucherInput,
  ) {
    return this.combosService.upsertVoucher(user.userId, body);
  }

  @ApiBearerAuth()
  @Get('avatar-badges')
  @ApiOperation({
    summary: 'Tủ Huy hiệu Dũng sĩ & Phụ kiện trang trí Khung Avatar của bé',
  })
  listBadges(@Query('petId') petId?: string) {
    return this.combosService.listAvatarBadgesForPet(petId);
  }

  @ApiBearerAuth()
  @Post('redeem-coins')
  @ApiOperation({ summary: 'Đổi xu Paw Coins lấy Voucher hoặc mở khóa Khung Avatar mới' })
  redeemCoins(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(RedeemPawCoinsRewardSchema))
    body: { rewardType: 'VOUCHER' | 'AVATAR_BADGE'; targetCode: string; petId?: string | null },
  ) {
    return this.combosService.redeemPawCoinsReward(user, body);
  }

  @ApiBearerAuth()
  @Post('equip-avatar-badge')
  @ApiOperation({ summary: 'Đeo phụ kiện khung Avatar lên Thẻ Căn Cước Pet ID của bé' })
  equipBadge(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(EquipAvatarBadgeSchema))
    body: { petId: string; badgeCode: string },
  ) {
    return this.combosService.equipPetAvatarBadge(user, body.petId, body.badgeCode);
  }

  @ApiBearerAuth()
  @Get('pets/:petId/memories-wrapped')
  @ApiOperation({
    summary: 'Album Hành Trình Lớn Khôn & Thiệp Tổng Kết Cuối Năm "1 Năm Của Boss" (Pet Wrapped)',
  })
  getMemoriesWrapped(
    @CurrentUser() user: RequestUser,
    @Param('petId') petId: string,
    @Query('year') year?: string,
  ) {
    return this.memoriesService.getGrowthTimelineAndAnnualWrapped(
      user,
      petId,
      year ? Number(year) : undefined,
    );
  }

  @ApiBearerAuth()
  @Get('pets/:petId/birthday-box')
  @ApiOperation({ summary: 'Kiểm tra & mở Hộp Quà Sinh Nhật cá nhân hóa (Birthday Pet Box)' })
  getBirthdayBox(@CurrentUser() user: RequestUser, @Param('petId') petId: string) {
    return this.memoriesService.getOrCreateBirthdayBox(user, petId);
  }

  @ApiBearerAuth()
  @Post('birthday-box/:offerId/claim')
  @ApiOperation({ summary: 'Chạm mở nắp Hộp Quà Sinh Nhật & lưu đặc quyền vào tài khoản' })
  claimBirthdayBox(@CurrentUser() user: RequestUser, @Param('offerId') offerId: string) {
    return this.memoriesService.claimBirthdayBox(user, offerId);
  }
}
