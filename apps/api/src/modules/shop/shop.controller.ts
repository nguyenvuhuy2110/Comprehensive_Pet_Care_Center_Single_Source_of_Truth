import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AdjustInventorySchema,
  CancelShopOrderSchema,
  CreateShopOrderInput,
  CreateShopOrderSchema,
  OrderStatus,
  UpsertProductInput,
  UpsertProductSchema,
  UserRole,
} from '@pawfect/shared';
import { z } from 'zod';
import { CurrentUser, Public, RequestUser, Roles } from '../../common/auth/auth.decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ShopInventoryService } from './shop-inventory.service';
import { ShopOrdersService } from './shop-orders.service';

@ApiTags('Smart Pet Shop, Multi-Branch Inventory, VietQR & Smart Pantry')
@Controller('shop')
export class ShopController {
  constructor(
    private readonly inventoryService: ShopInventoryService,
    private readonly ordersService: ShopOrdersService,
  ) {}

  @Public()
  @Get('categories')
  @ApiOperation({ summary: 'Danh mục sản phẩm Pet Shop (Hạt khô, Pate, Thức ăn Y tế, Cát, Đồ chơi)' })
  listCategories() {
    return this.inventoryService.listCategories();
  }

  @Public()
  @Get('products')
  @ApiOperation({
    summary:
      'Kệ hàng thông minh: Truyền petId để tự gắn cờ Bác sĩ khuyên dùng (xanh Mint) & Cảnh báo đỏ Dị ứng!',
  })
  listProducts(
    @Query('branchId') branchId?: string,
    @Query('categorySlug') categorySlug?: string,
    @Query('search') search?: string,
    @Query('petId') petId?: string,
    @Query('lowStockOnly') lowStockOnly?: string,
  ) {
    return this.inventoryService.listProducts({
      branchId,
      categorySlug,
      search,
      petId,
      lowStockOnly: lowStockOnly === 'true',
    });
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('products')
  @ApiOperation({ summary: 'Thêm mới hoặc cập nhật sản phẩm Pet Shop & thành phần nguyên liệu' })
  upsertProduct(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(UpsertProductSchema)) body: UpsertProductInput,
  ) {
    return this.inventoryService.upsertProduct(user.userId, body);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN, UserRole.RECEPTIONIST)
  @Post('inventory/adjust')
  @ApiOperation({
    summary: 'Nhập / Xuất điều chỉnh tồn kho theo chi nhánh (Chống âm kho & ghi nhật ký AuditLog)',
  })
  adjustInventory(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(AdjustInventorySchema))
    body: {
      branchId: string;
      productId: string;
      deltaQuantity: number;
      lowStockThreshold?: number;
      reason: string;
    },
  ) {
    return this.inventoryService.adjustBranchInventory(user.userId, body);
  }

  @ApiBearerAuth()
  @Get('spa-pickup-suggestions/:appointmentId')
  @ApiOperation({
    summary:
      'Đề xuất thông minh "Tiện tay gom đơn nhận tại quầy lúc đón bé đi Spa (-5% + 0đ ship)"',
  })
  spaPickupSuggestions(@Param('appointmentId') appointmentId: string) {
    return this.ordersService.getSpaPickupSuggestions(appointmentId);
  }

  @ApiBearerAuth()
  @Post('orders')
  @ApiOperation({
    summary:
      'Tạo đơn hàng (Giao tận nhà / Gom đón bé Spa -5% / Bán POS tại quầy) + Sinh mã VietQR động',
  })
  createOrder(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(CreateShopOrderSchema)) body: CreateShopOrderInput,
  ) {
    return this.ordersService.createOrder(user, body);
  }

  @ApiBearerAuth()
  @Get('orders')
  @ApiOperation({
    summary: 'Danh sách đơn hàng (Hỗ trợ lọc riêng các đơn Khách nhận lúc đón bé Spa cho Lễ tân)',
  })
  listOrders(
    @CurrentUser() user: RequestUser,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
    @Query('spaPickupOnly') spaPickupOnly?: string,
  ) {
    return this.ordersService.listOrders(user, {
      branchId,
      status,
      spaPickupOnly: spaPickupOnly === 'true',
    });
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN, UserRole.RECEPTIONIST)
  @Patch('orders/:id/fulfillment')
  @ApiOperation({
    summary:
      'Lễ tân xác nhận thanh toán VietQR, đóng gói sẵn ở quầy đón bé hoặc hoàn tất đơn (+Đổ đầy bát Smart Pantry)',
  })
  updateFulfillment(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(
      new ZodValidationPipe(
        z.object({
          status: z.nativeEnum(OrderStatus),
          markPaid: z.boolean().optional(),
        }),
      ),
    )
    body: { status: OrderStatus; markPaid?: boolean },
  ) {
    return this.ordersService.updateOrderFulfillment(user, id, body);
  }

  @ApiBearerAuth()
  @Post('orders/:id/cancel')
  @ApiOperation({
    summary: 'Hủy đơn hàng & tự động hoàn trả số lượng tồn kho về đúng chi nhánh',
  })
  cancelOrder(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(CancelShopOrderSchema)) body: { reason: string },
  ) {
    return this.ordersService.cancelOrder(user, id, body.reason);
  }

  @ApiBearerAuth()
  @Get('smart-pantry')
  @ApiOperation({
    summary: 'Tủ đồ ăn của bé (Smart Pantry): Đếm ngược số ngày còn lại trong bát hạt/cát',
  })
  listSmartPantry(@CurrentUser() user: RequestUser, @Query('petId') petId?: string) {
    return this.ordersService.listSmartPantryBowls(user, petId);
  }
}
