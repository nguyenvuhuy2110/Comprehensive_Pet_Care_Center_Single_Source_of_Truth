import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  AnalyticsPeriod,
  AnalyticsQueryInput,
  AvatarBadgeItemDto,
  BoardingSessionCardDto,
  buildExecutiveAnalyticsCsv,
  ComboPackageCardDto,
  CreateServiceReviewInput,
  CustomerComboPassCardDto,
  DEFAULT_AVATAR_BADGES,
  ExecutiveDashboardDto,
  GroomingStyleDto,
  maskCustomerPhoneForRole,
  MembershipTier,
  NotificationCenterResponseDto,
  PetAgeGroup,
  PetCardDto,
  PetSpecies,
  ProductCategoryType,
  PublicPetTagResponseDto,
  resolveNotificationCategoryMeta,
  ReviewableAppointmentDto,
  ServiceCategory,
  ServiceReviewDto,
  ShopProductCardDto,
  SmartPantryBowlDto,
  SpaServiceCatalogDto,
  StaffKpiItemDto,
  SymptomTriageFlowDto,
  UpsertComboPackageInput,
  UpsertHappyHourRuleInput,
  UpsertProductInput,
  UpsertVoucherInput,
  UserRole,
} from '@pawfect/shared';
import * as fs from 'fs';
import * as path from 'path';
import { RequestUser } from '../auth/auth.decorators';
import { LiveCenterStoreService } from './live-center.store';

interface PersistedCatalogData {
  products: ShopProductCardDto[];
  spaServices: SpaServiceCatalogDto[];
  lookbookStyles: GroomingStyleDto[];
  comboPackages: ComboPackageCardDto[];
  comboPasses: CustomerComboPassCardDto[];
  happyHourRules: Array<{
    id: string;
    name: string;
    branchId: string | null;
    daysOfWeek: number[];
    startTime: string;
    endTime: string;
    discountPercent: number;
    appliesToCategories: ServiceCategory[];
    isActive: boolean;
  }>;
  vouchers: Array<{
    id: string;
    code: string;
    title: string;
    discountPercent: number | null;
    discountAmountVnd: number | null;
    minOrderVnd: number;
    coinCost: number;
    isActive: boolean;
  }>;
  reviews: ServiceReviewDto[];
}

@Injectable()
export class LiveModulesAdapterService {
  private readonly logger = new Logger(LiveModulesAdapterService.name);
  private readonly catalogFilePath: string;
  private catalog: PersistedCatalogData;

  constructor(private readonly liveStore: LiveCenterStoreService) {
    const dataDir = path.resolve(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.catalogFilePath = path.join(dataDir, 'pawfect-live-catalog.json');
    this.catalog = this.loadOrSeedCatalog();
  }

  private saveCatalog(): void {
    try {
      const tmp = `${this.catalogFilePath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.catalog, null, 2), 'utf8');
      fs.renameSync(tmp, this.catalogFilePath);
    } catch (err) {
      this.logger.warn(`Lưu catalog JSON cảnh báo: ${(err as Error).message}`);
    }
  }

  private resolveActorDisplayName(user: RequestUser): string {
    const u = this.liveStore.getStateRef().users.find((x) => x.id === user.userId);
    return u?.fullName || user.phone || 'Nhân sự Pawfect';
  }

  private loadOrSeedCatalog(): PersistedCatalogData {
    if (fs.existsSync(this.catalogFilePath)) {
      try {
        const parsed = JSON.parse(
          fs.readFileSync(this.catalogFilePath, 'utf8'),
        ) as PersistedCatalogData;
        if (Array.isArray(parsed.products) && Array.isArray(parsed.spaServices)) {
          return parsed;
        }
      } catch {
        // fallback seed
      }
    }

    const seeded: PersistedCatalogData = {
      products: [
        {
          id: 'prd-derma',
          sku: 'VET-DOG-DERMA-15KG',
          slug: 'hat-y-te-viem-da-di-ung-hypoallergenic-1-5kg',
          categorySlug: 'thuc-an-y-te-ke-don',
          categoryName: 'Thức Ăn Y Tế Bác Sĩ Khuyên Dùng',
          categoryType: ProductCategoryType.VET_PRESCRIPTION_DIET,
          categoryEmoji: '💚',
          name: 'Hạt Y Tế Thủy Phân Hỗ Trợ Viêm Da & Dị Ứng 1.5kg',
          brand: 'Royal Canin Vet Diet',
          description: 'Đạm thủy phân an toàn tuyệt đối cho cún bị viêm da dị ứng thức ăn.',
          priceVnd: 520000,
          salePriceVnd: null,
          effectivePriceVnd: 520000,
          targetSpecies: [PetSpecies.DOG],
          targetAgeGroup: PetAgeGroup.ALL_AGES,
          ingredients: ['Đạm đậu nành thủy phân', 'Tinh bột tinh chế', 'EPA & DHA'],
          isVetPrescription: true,
          packageWeightGrams: 1500,
          dailyGramPerKg: 21,
          stockQuantity: 14,
          lowStockThreshold: 5,
          isLowStock: false,
        },
        {
          id: 'prd-salmon',
          sku: 'FD-DOG-SALMON-2KG',
          slug: 'hat-ca-hoi-hypoallergenic-cho-poodle-2kg',
          categorySlug: 'hat-kho-dinh-duong',
          categoryName: 'Hạt Khô Dinh Dưỡng',
          categoryType: ProductCategoryType.DRY_FOOD,
          categoryEmoji: '🥣',
          name: 'Hạt Cá Hồi Hữu Cơ Mượt Lông Cho Poodle (Không Gà) 2kg',
          brand: 'Natural Core',
          description: 'Giàu Omega-3 giúp lông xoăn bóng mượt, không chứa đạm gà.',
          priceVnd: 395000,
          salePriceVnd: null,
          effectivePriceVnd: 395000,
          targetSpecies: [PetSpecies.DOG],
          targetAgeGroup: PetAgeGroup.ADULT,
          ingredients: ['Cá hồi hữu cơ', 'Khoai lang', 'Dầu cá Omega-3'],
          isVetPrescription: false,
          packageWeightGrams: 2000,
          dailyGramPerKg: 22,
          stockQuantity: 4,
          lowStockThreshold: 5,
          isLowStock: true,
        },
        {
          id: 'prd-pate-tuna',
          sku: 'FD-PATE-TUNA-4',
          slug: 'sup-thuong-ca-ngu-ciao-4-thanh',
          categorySlug: 'pate-sup-thuong',
          categoryName: 'Pate & Súp Thưởng',
          categoryType: ProductCategoryType.WET_FOOD_PATE,
          categoryEmoji: '🐟',
          name: 'Súp Thưởng Cá Ngừ & Sò Điệp Ciao (Gói 4 thanh)',
          brand: 'Ciao Churu',
          description: 'Món khoái khẩu của các bé mèo và cún nhỏ sau khi đi Spa về.',
          priceVnd: 65000,
          salePriceVnd: 59000,
          effectivePriceVnd: 59000,
          targetSpecies: [PetSpecies.CAT, PetSpecies.DOG],
          targetAgeGroup: PetAgeGroup.ALL_AGES,
          ingredients: ['Cá ngừ đại dương', 'Chiết xuất sò điệp', 'Vitamin E'],
          isVetPrescription: false,
          packageWeightGrams: 56,
          dailyGramPerKg: null,
          stockQuantity: 18,
          lowStockThreshold: 8,
          isLowStock: false,
        },
        {
          id: 'prd-tofu-litter',
          sku: 'HYG-TOFU-6L',
          slug: 'cat-dau-nanh-huu-co-tra-xanh-6l',
          categorySlug: 'cat-ve-sinh-cham-soc',
          categoryName: 'Cát Vệ Sinh & Chăm Sóc',
          categoryType: ProductCategoryType.CAT_LITTER,
          categoryEmoji: '🌿',
          name: 'Cát Đậu Nành Hữu Cơ Hương Trà Xanh (6L)',
          brand: 'Pawfect Eco',
          description: 'Vón cục tức thì trong 2 giây, không bụi, xả trực tiếp bồn cầu.',
          priceVnd: 135000,
          salePriceVnd: null,
          effectivePriceVnd: 135000,
          targetSpecies: [PetSpecies.CAT],
          targetAgeGroup: PetAgeGroup.ALL_AGES,
          ingredients: ['Bã đậu nành tự nhiên', 'Tinh chất trà xanh'],
          isVetPrescription: false,
          packageWeightGrams: 2400,
          dailyGramPerKg: null,
          stockQuantity: 19,
          lowStockThreshold: 6,
          isLowStock: false,
        },
        {
          id: 'prd-toy-duck',
          sku: 'TY-DUCK-PLUSH-01',
          slug: 'vit-bong-keu-chip-chip-chong-chan',
          categorySlug: 'do-choi-phu-kien-xinh',
          categoryName: 'Đồ Chơi & Phụ Kiện Xinh',
          categoryType: ProductCategoryType.TOYS,
          categoryEmoji: '🧸',
          name: 'Vịt Bông Kêu Chíp Chíp Chống Chán Pastel',
          brand: 'Pawfect Play',
          description: 'Vải nhung mềm êm răng, giúp bé giảm stress khi ở nhà một mình.',
          priceVnd: 95000,
          salePriceVnd: null,
          effectivePriceVnd: 95000,
          targetSpecies: [PetSpecies.DOG],
          targetAgeGroup: PetAgeGroup.ALL_AGES,
          ingredients: ['Vải nhung mềm', 'Bông kháng khuẩn'],
          isVetPrescription: false,
          packageWeightGrams: null,
          dailyGramPerKg: null,
          stockQuantity: 3,
          lowStockThreshold: 5,
          isLowStock: true,
        },
      ],
      spaServices: [
        {
          id: 'srv-bath',
          code: 'SPA-HERBAL-BATH',
          name: 'Tắm Thảo Dược & Vệ Sinh 8 Bước',
          category: ServiceCategory.SPA_BATH,
          description: 'Tắm 2 nước thảo dược, vệ sinh tai, cắt dũa móng, vắt tuyến hôi & xịt dưỡng.',
          basePriceVnd: 150000,
          baseDurationMin: 60,
          iconEmoji: '🫧',
          priceTiers: [
            { id: 't1', species: PetSpecies.DOG, minWeightKg: 0, maxWeightKg: 2, priceVnd: 140000, durationMin: 45 },
            { id: 't2', species: PetSpecies.DOG, minWeightKg: 2, maxWeightKg: 5, priceVnd: 180000, durationMin: 60 },
            { id: 't3', species: PetSpecies.DOG, minWeightKg: 5, maxWeightKg: 10, priceVnd: 240000, durationMin: 75 },
            { id: 't4', species: PetSpecies.DOG, minWeightKg: 10, maxWeightKg: 20, priceVnd: 330000, durationMin: 105 },
            { id: 't5', species: PetSpecies.CAT, minWeightKg: 0, maxWeightKg: 6, priceVnd: 170000, durationMin: 55 },
          ],
        },
        {
          id: 'srv-groom',
          code: 'SPA-FULL-GROOMING',
          name: 'Tắm Sấy & Cắt Tỉa Tạo Kiểu Master',
          category: ServiceCategory.SPA_GROOMING,
          description: 'Full 8 bước tắm vệ sinh + cắt tỉa tạo kiểu kéo tay Teddy Bear / Boo / Sư tử.',
          basePriceVnd: 290000,
          baseDurationMin: 90,
          iconEmoji: '✂️',
          priceTiers: [
            { id: 'g1', species: PetSpecies.DOG, minWeightKg: 0, maxWeightKg: 5, priceVnd: 320000, durationMin: 90 },
            { id: 'g2', species: PetSpecies.DOG, minWeightKg: 5, maxWeightKg: 10, priceVnd: 390000, durationMin: 110 },
            { id: 'g3', species: PetSpecies.DOG, minWeightKg: 10, maxWeightKg: 20, priceVnd: 490000, durationMin: 135 },
            { id: 'g4', species: PetSpecies.CAT, minWeightKg: 0, maxWeightKg: 6, priceVnd: 340000, durationMin: 90 },
          ],
        },
        {
          id: 'srv-mud',
          code: 'SPA-MUD-AROMA',
          name: 'Ủ Bùn Khoáng Biển Chết & Massage Thư Giãn',
          category: ServiceCategory.SPA_BATH,
          description: 'Ủ bùn khoáng dưỡng ẩm da, phục hồi lông xơ rối & khử mùi hôi lâu dài.',
          basePriceVnd: 260000,
          baseDurationMin: 75,
          iconEmoji: '🌿',
          priceTiers: [
            { id: 'm1', species: PetSpecies.DOG, minWeightKg: 0, maxWeightKg: 5, priceVnd: 260000, durationMin: 75 },
            { id: 'm2', species: PetSpecies.DOG, minWeightKg: 5, maxWeightKg: 12, priceVnd: 320000, durationMin: 90 },
            { id: 'm3', species: PetSpecies.CAT, minWeightKg: 0, maxWeightKg: 6, priceVnd: 270000, durationMin: 75 },
          ],
        },
      ],
      lookbookStyles: [
        {
          id: 'style-teddy',
          code: 'STYLE-TEDDY-BEAR',
          name: 'Teddy Bear Mặt Gấu Bông Tròn',
          species: PetSpecies.DOG,
          recommendedBreeds: ['Toy Poodle', 'Bichon Frise', 'Maltipoo'],
          description: 'Tỉa đầu tròn bo má bồng bềnh, chân ống sáo gọn gàng không dính bẩn.',
          bladeFormulaSummary: 'Lưỡi 6mm thân • Kéo cong tỉa mặt tròn 3D',
          imageUrl: '/mochi-pixar-happy.png',
        },
        {
          id: 'style-lion-cat',
          code: 'STYLE-LION-SUMMER',
          name: 'Bờm Sư Tử Mùa Hè Siêu Mát',
          species: PetSpecies.CAT,
          recommendedBreeds: ['Anh Lông Ngắn', 'Anh Lông Dài', 'Ba Tư'],
          description: 'Cạo thoáng lưng 3mm, giữ bờm cổ xù đáng yêu & chỏm đuôi bông.',
          bladeFormulaSummary: 'Lưỡi 3mm thân • Giữ bờm cổ & chỏm đuôi',
          imageUrl: '/bo-pixar-happy.png',
        },
      ],
      comboPackages: [
        {
          id: 'combo-bath-5',
          code: 'COMBO-BATH-5',
          name: 'Sổ Tắm Thơm 5 Lượt Tiết Kiệm',
          description: 'Dùng cho mọi bé trong gia đình, tặng kèm 1 lượt cắt móng + vệ sinh tai.',
          serviceId: 'srv-bath',
          serviceName: 'Tắm Thảo Dược & Vệ Sinh 8 Bước',
          paidSessions: 4,
          bonusSessions: 1,
          totalSessions: 5,
          priceVnd: 750000,
          validityDays: 180,
        },
        {
          id: 'combo-groom-4',
          code: 'COMBO-GROOM-4',
          name: 'Sổ Master Grooming 4 Lượt VIP',
          description: 'Cắt tỉa tạo kiểu toàn diện suốt 6 tháng, ưu tiên khung giờ đẹp cuối tuần.',
          serviceId: 'srv-groom',
          serviceName: 'Tắm Sấy & Cắt Tỉa Tạo Kiểu Master',
          paidSessions: 3,
          bonusSessions: 1,
          totalSessions: 4,
          priceVnd: 1120000,
          validityDays: 180,
        },
      ],
      comboPasses: [
        {
          id: 'pass-mochi-01',
          passQrCode: 'STAMP-MOCHI-8899',
          comboName: 'Sổ Tắm Đóng Dấu Chân: Mua 10 Tặng 2 Buổi Tắm Thảo Dược',
          serviceName: 'Tắm Thảo Dược & Vệ Sinh 8 Bước',
          ownerName: 'Phạm Thảo Vy (Mẹ Mochi)',
          petId: 'pet-mochi',
          petName: 'Mochi',
          totalSessions: 12,
          usedSessions: 4,
          remainingSessions: 8,
          expiresAt: new Date(Date.now() + 290 * 86_400_000).toISOString(),
          purchasedAt: new Date(Date.now() - 75 * 86_400_000).toISOString(),
          familyCoOwnersAllowed: ['Ba Gia Bảo (Hoàng Gia Bảo • 0912345679)'],
        },
      ],
      happyHourRules: [
        {
          id: 'hh-1',
          name: 'Giờ Vàng Thư Giãn Thứ 3 – Thứ 5 (09:00 – 14:00)',
          branchId: null,
          daysOfWeek: [2, 3, 4],
          startTime: '09:00',
          endTime: '14:00',
          discountPercent: 15,
          appliesToCategories: [ServiceCategory.SPA_BATH, ServiceCategory.SPA_GROOMING],
          isActive: true,
        },
      ],
      vouchers: [
        {
          id: 'vch-welcome',
          code: 'PAW50K',
          title: 'Giảm 50.000đ đơn Spa & Pet Shop từ 250K',
          discountPercent: null,
          discountAmountVnd: 50000,
          minOrderVnd: 250000,
          coinCost: 80,
          isActive: true,
        },
        {
          id: 'vch-spa10',
          code: 'PAWFECT10',
          title: 'Giảm 10% trọn gói Cắt tỉa Master Grooming',
          discountPercent: 10,
          discountAmountVnd: null,
          minOrderVnd: 200000,
          coinCost: 120,
          isActive: true,
        },
      ],
      reviews: [
        {
          id: 'rev-1',
          appointmentId: 'spa-seed-q1',
          serviceName: 'Tắm Sấy & Cắt Tỉa Tạo Kiểu Master',
          serviceCategory: ServiceCategory.SPA_GROOMING,
          petId: 'pet-mochi',
          petName: 'Mochi',
          petSpecies: PetSpecies.DOG,
          customerId: 'cust-1',
          customerName: 'Phạm Thảo Vy',
          staffProfileId: 'staff-groomer-q1',
          staffName: 'Lê Ngọc Mai',
          staffRole: UserRole.GROOMER,
          staffTitle: 'Master Groomer Quận 1',
          branchId: 'br-q1',
          branchName: 'Pawfect Care — Quận 1',
          rating: 5,
          comment: 'Bé Mochi về thơm mùi đào sữa, mặt tỉa tròn xoe như gấu bông luôn!',
          photoUrls: [],
          createdAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
        },
      ],
    };

    this.catalog = seeded;
    this.saveCatalog();
    return seeded;
  }

  // ==================== PETS & PUBLIC TAG ====================

  listPets(user: RequestUser, search?: string): PetCardDto[] {
    const snap = this.liveStore.getSnapshotForViewer(user);
    const q = search?.trim().toLowerCase();
    if (!q) return snap.pets;
    return snap.pets.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.breed.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q) ||
        p.ownerPhone.includes(q) ||
        p.qrTagCode.toLowerCase().includes(q),
    );
  }

  getPetById(user: RequestUser, petId: string): PetCardDto {
    const pet = this.listPets(user).find((p) => p.id === petId);
    if (!pet) throw new NotFoundException('Không tìm thấy hồ sơ thú cưng');
    return pet;
  }

  getPublicPetTag(code: string): PublicPetTagResponseDto {
    const state = this.liveStore.getStateRef();
    const pet = state.pets.find(
      (p) => p.qrTagCode.toLowerCase() === code.trim().toLowerCase(),
    );
    if (!pet) {
      throw new NotFoundException('Không tìm thấy mã vòng cổ QR thú cưng này');
    }
    return {
      qrTagCode: pet.qrTagCode,
      petName: pet.name,
      species: pet.species,
      breed: pet.breed,
      gender: pet.gender,
      weightKg: pet.weightKg,
      avatarUrl: pet.avatarUrl,
      equippedFrameCode: pet.equippedFrameCode,
      emergencyContactNote:
        pet.emergencyContactNote ||
        'Bé đang đi lạc, xin vui lòng liên hệ trung tâm Pawfect Care gần nhất để đưa bé về nhà.',
      criticalAllergies: pet.allergies.map((a) => `${a.allergenName} (${a.severity})`),
      familyContacts: [
        {
          label: 'Chủ nuôi chính',
          displayName: pet.ownerName,
          phone: maskCustomerPhoneForRole(pet.ownerPhone, UserRole.GROOMER),
        },
      ],
      supportClinics: state.branches.map((b) => ({
        name: b.name,
        address: b.address,
        phone: b.phone,
      })),
    };
  }

  reportFoundPetLocation(
    code: string,
    input: {
      finderName?: string;
      finderPhone?: string;
      note: string;
      latitude?: number | null;
      longitude?: number | null;
    },
  ) {
    const state = this.liveStore.getStateRef();
    const pet = state.pets.find(
      (p) => p.qrTagCode.toLowerCase() === code.trim().toLowerCase(),
    );
    if (!pet) throw new NotFoundException('Không tìm thấy vòng cổ QR');

    const mapsLink =
      input.latitude && input.longitude
        ? `https://maps.google.com/?q=${input.latitude},${input.longitude}`
        : null;

    this.liveStore.broadcastExternalChange({
      eventType: 'PET_PROFILE_UPDATED',
      title: `🚨 Đã có người tìm thấy bé ${pet.name} (${pet.qrTagCode})!`,
      body: `${input.finderName || 'Người tốt bụng'} (${input.finderPhone || 'Chưa để lại SĐT'}): ${input.note}${mapsLink ? ` • ${mapsLink}` : ''}`,
      rawCategory: 'SOS_EMERGENCY',
      branchId: null,
      branchName: 'Toàn chuỗi Pawfect Care',
      targetUserIds: [pet.ownerId],
      targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST],
      actorName: input.finderName || 'Người tìm thấy bé',
      actorRole: UserRole.CUSTOMER,
      deepLinkWeb: '/pets',
      deepLinkMobile: '/(tabs)/pets',
    });

    return {
      sentToFamilyCount: 1 + pet.coOwners.length,
      mapsLink,
      message: `Đã gửi thông báo khẩn cấp kèm vị trí tới gia đình bé ${pet.name} và quầy Lễ tân Pawfect Care!`,
    };
  }

  // ==================== SPA ====================

  listSpaServices(): SpaServiceCatalogDto[] {
    return this.catalog.spaServices;
  }

  listLookbookStyles(species?: string): GroomingStyleDto[] {
    if (!species) return this.catalog.lookbookStyles;
    return this.catalog.lookbookStyles.filter((s) => s.species === species);
  }

  listBranchGroomers(branchId?: string) {
    const state = this.liveStore.getStateRef();
    return state.users
      .filter(
        (u) =>
          u.role === UserRole.GROOMER &&
          u.isActive &&
          (!branchId || u.branchId === branchId),
      )
      .map((u) => ({
        id: u.id,
        fullName: u.fullName,
        staffTitle: u.staffTitle || 'Master Groomer',
        specialties: u.specialties,
        ratingAvg: u.ratingAvg ?? 4.9,
        branchId: u.branchId,
      }));
  }

  listSpaAppointments(user: RequestUser, branchId?: string) {
    return this.liveStore.getSnapshotForViewer(user, branchId).spaAppointments;
  }

  // ==================== SHOP & INVENTORY ====================

  listShopCategories() {
    return [
      { id: 'cat-dry', slug: 'hat-kho-dinh-duong', type: ProductCategoryType.DRY_FOOD, name: 'Hạt Khô Dinh Dưỡng', sortOrder: 1 },
      { id: 'cat-vet', slug: 'thuc-an-y-te-ke-don', type: ProductCategoryType.VET_PRESCRIPTION_DIET, name: 'Thức Ăn Y Tế Bác Sĩ Khuyên Dùng', sortOrder: 2 },
      { id: 'cat-pate', slug: 'pate-sup-thuong', type: ProductCategoryType.WET_FOOD_PATE, name: 'Pate & Súp Thưởng', sortOrder: 3 },
      { id: 'cat-hyg', slug: 'cat-ve-sinh-cham-soc', type: ProductCategoryType.CAT_LITTER, name: 'Cát Vệ Sinh & Chăm Sóc', sortOrder: 4 },
      { id: 'cat-toy', slug: 'do-choi-phu-kien-xinh', type: ProductCategoryType.TOYS, name: 'Đồ Chơi & Phụ Kiện Xinh', sortOrder: 5 },
    ];
  }

  listShopProducts(params: {
    search?: string;
    lowStockOnly?: boolean;
  }): ShopProductCardDto[] {
    let items = [...this.catalog.products];
    if (params.lowStockOnly) {
      items = items.filter((p) => p.isLowStock || p.stockQuantity <= p.lowStockThreshold);
    }
    if (params.search?.trim()) {
      const q = params.search.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.brand || '').toLowerCase().includes(q),
      );
    }
    return items;
  }

  upsertShopProduct(input: UpsertProductInput): ShopProductCardDto {
    const existing = this.catalog.products.find(
      (p) => p.sku.toLowerCase() === input.sku.trim().toLowerCase(),
    );
    if (existing) {
      existing.name = input.name;
      existing.priceVnd = input.priceVnd;
      existing.salePriceVnd = input.salePriceVnd ?? null;
      existing.effectivePriceVnd = input.salePriceVnd ?? input.priceVnd;
      existing.description = input.description ?? existing.description;
      existing.brand = input.brand ?? existing.brand;
      this.saveCatalog();
      this.liveStore.broadcastExternalChange();
      return existing;
    }

    const created: ShopProductCardDto = {
      id: `prd-${Date.now()}`,
      sku: input.sku.trim().toUpperCase(),
      slug: input.sku.trim().toLowerCase(),
      categorySlug: input.categorySlug || 'do-choi-phu-kien-xinh',
      categoryName: 'Sản phẩm Pet Shop',
      categoryType: ProductCategoryType.TOYS,
      categoryEmoji: '🧸',
      name: input.name.trim(),
      brand: input.brand || 'Pawfect Care',
      description: input.description ?? null,
      priceVnd: input.priceVnd,
      salePriceVnd: input.salePriceVnd ?? null,
      effectivePriceVnd: input.salePriceVnd ?? input.priceVnd,
      targetSpecies: input.targetSpecies ?? [PetSpecies.DOG, PetSpecies.CAT],
      targetAgeGroup: input.targetAgeGroup ?? PetAgeGroup.ALL_AGES,
      ingredients: input.ingredients ?? [],
      isVetPrescription: Boolean(input.isVetPrescription),
      packageWeightGrams: input.packageWeightGrams ?? null,
      dailyGramPerKg: input.dailyGramPerKg ?? null,
      stockQuantity: input.initialStockPerBranch ?? 20,
      lowStockThreshold: 5,
      isLowStock: false,
    };
    this.catalog.products.unshift(created);
    this.saveCatalog();
    this.liveStore.broadcastExternalChange();
    return created;
  }

  adjustBranchInventory(input: {
    branchId: string;
    productId: string;
    deltaQuantity: number;
    lowStockThreshold?: number;
  }): ShopProductCardDto {
    const prod = this.catalog.products.find((p) => p.id === input.productId);
    if (!prod) throw new NotFoundException('Không tìm thấy sản phẩm trong kho');

    prod.stockQuantity = Math.max(0, prod.stockQuantity + input.deltaQuantity);
    if (typeof input.lowStockThreshold === 'number') {
      prod.lowStockThreshold = Math.max(1, input.lowStockThreshold);
    }
    prod.isLowStock = prod.stockQuantity <= prod.lowStockThreshold;
    this.saveCatalog();

    this.liveStore.broadcastExternalChange({
      eventType: 'SHOP_ORDER_UPDATED',
      title: `Kho hàng cập nhật: ${prod.name} (tồn ${prod.stockQuantity})`,
      body: `Điều chỉnh ${input.deltaQuantity >= 0 ? '+' : ''}${input.deltaQuantity} sản phẩm (${prod.sku}).`,
      rawCategory: 'SHOP_ORDER',
      branchId: input.branchId || null,
      branchName: null,
      targetUserIds: [],
      targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST],
      actorName: 'Quản lý Kho',
      actorRole: UserRole.ADMIN,
      deepLinkWeb: '/inventory',
      deepLinkMobile: null,
    });
    return prod;
  }

  listShopOrders(user: RequestUser, branchId?: string) {
    return this.liveStore.getSnapshotForViewer(user, branchId).orders;
  }

  listSmartPantryBowls(user: RequestUser): SmartPantryBowlDto[] {
    const snap = this.liveStore.getSnapshotForViewer(user);
    const firstPet = snap.pets[0];
    if (!firstPet) return [];
    return [
      {
        id: 'pantry-1',
        petId: firstPet.id,
        petName: firstPet.name,
        productId: 'prd-salmon',
        productSku: 'FD-DOG-SALMON-2KG',
        productName: 'Hạt Cá Hồi Hữu Cơ Mượt Lông Cho Poodle (2kg)',
        packageWeightGrams: 2000,
        dailyConsumptionGrams: 85,
        purchasedAt: new Date(Date.now() - 20 * 86_400_000).toISOString(),
        estimatedRunOutDate: new Date(Date.now() + 5 * 86_400_000).toISOString(),
        daysLeft: 5,
        fillPercent: 22,
        needsRefillAlert: true,
      },
    ];
  }

  // ==================== VET & HOTEL ====================

  listSosAlerts(user: RequestUser, branchId?: string) {
    return this.liveStore.getSnapshotForViewer(user, branchId).sosAlerts;
  }

  listHotelSessions(user: RequestUser, branchId?: string): BoardingSessionCardDto[] {
    return this.liveStore.getSnapshotForViewer(user, branchId).hotelSessions;
  }

  listSymptomTriageFlows(): SymptomTriageFlowDto[] {
    return [
      {
        id: 'triage-vomit-1',
        code: 'TRIAGE_VOMIT',
        title: 'Bé nôn ói / bỏ ăn đột ngột',
        symptomCategory: 'TIÊU HÓA',
        iconEmoji: '🩺',
        greenAdvice: 'Cho bé nhịn ăn nhẹ 4–6 tiếng, uống từng ngụm nước ấm nhỏ và theo dõi thêm.',
        yellowAdvice: 'Đặt lịch khám lâm sàng trong hôm nay để bác sĩ kiểm tra dạ dày và bù điện giải.',
        redEmergencyAdvice: 'BẤM NÚT SOS NGAY! Đưa bé tới cơ sở Pawfect Care gần nhất để cấp cứu kịp thời.',
        questions: [
          {
            id: 'q1',
            question: 'Bé có nôn quá 3 lần trong 6 giờ qua không?',
            options: [
              { label: 'Không, chỉ 1 lần nhẹ', score: 1 },
              { label: 'Có, nôn nhiều lần liên tiếp', score: 4 },
            ],
          },
          {
            id: 'q2',
            question: 'Bé có lờ đờ, nằm một chỗ hoặc nghi ăn phải dị vật / socola không?',
            options: [
              { label: 'Vẫn chạy chơi bình thường', score: 0 },
              { label: 'Lờ đờ / nghi ngộ độc', score: 5 },
            ],
          },
        ],
      },
    ];
  }

  // ==================== LOYALTY ====================

  listComboPackages(): ComboPackageCardDto[] {
    return this.catalog.comboPackages;
  }

  upsertComboPackage(input: UpsertComboPackageInput): ComboPackageCardDto {
    const totalSessions = (input.paidSessions || 4) + (input.bonusSessions || 1);
    const existing = this.catalog.comboPackages.find(
      (c) => c.code.toLowerCase() === input.code.trim().toLowerCase(),
    );
    if (existing) {
      existing.name = input.name;
      existing.priceVnd = input.priceVnd;
      existing.paidSessions = input.paidSessions;
      existing.bonusSessions = input.bonusSessions;
      existing.totalSessions = totalSessions;
      this.saveCatalog();
      this.liveStore.broadcastExternalChange();
      return existing;
    }
    const created: ComboPackageCardDto = {
      id: `combo-${Date.now()}`,
      code: input.code.trim().toUpperCase(),
      name: input.name,
      description: input.description ?? null,
      serviceId: input.serviceId || 'srv-bath',
      serviceName: 'Dịch vụ Spa Pawfect',
      paidSessions: input.paidSessions,
      bonusSessions: input.bonusSessions,
      totalSessions,
      priceVnd: input.priceVnd,
      validityDays: input.validityDays ?? 180,
    };
    this.catalog.comboPackages.unshift(created);
    this.saveCatalog();
    this.liveStore.broadcastExternalChange();
    return created;
  }

  listComboPasses(): CustomerComboPassCardDto[] {
    return this.catalog.comboPasses;
  }

  redeemComboStampQr(
    actor: RequestUser,
    input: { qrRedeemCode: string },
  ): CustomerComboPassCardDto {
    const pass = this.catalog.comboPasses.find(
      (p) => p.passQrCode.toLowerCase() === input.qrRedeemCode.trim().toLowerCase(),
    );
    if (!pass) {
      throw new NotFoundException('Không tìm thấy mã QR Sổ Tắm hợp lệ');
    }
    if (pass.remainingSessions <= 0) {
      throw new BadRequestException('Sổ tắm này đã sử dụng hết lượt');
    }
    pass.remainingSessions -= 1;
    pass.usedSessions += 1;
    this.saveCatalog();

    const actorName = this.resolveActorDisplayName(actor);
    this.liveStore.broadcastExternalChange({
      eventType: 'COMBO_STAMP_SLAMMED',
      title: `🎫 CỘP! Đã đóng dấu trừ 1 lượt ${pass.comboName}`,
      body: `Mã ${pass.passQrCode} (${pass.petName}) còn lại ${pass.remainingSessions}/${pass.totalSessions} buổi tắm.`,
      rawCategory: 'LOYALTY_REWARD',
      branchId: actor.branchId ?? null,
      branchName: null,
      targetUserIds: ['cust-1', 'cust-2'],
      targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST],
      actorName,
      actorRole: actor.role,
      deepLinkWeb: '/loyalty',
      deepLinkMobile: '/(tabs)/loyalty',
    });
    return pass;
  }

  listHappyHours() {
    return this.catalog.happyHourRules;
  }

  upsertHappyHour(input: UpsertHappyHourRuleInput) {
    const rule = {
      id: input.id || `hh-${Date.now()}`,
      name: input.name,
      branchId: input.branchId ?? null,
      daysOfWeek: input.daysOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      discountPercent: input.discountPercent,
      appliesToCategories: input.appliesToCategories ?? [ServiceCategory.SPA_BATH],
      isActive: input.isActive ?? true,
    };
    this.catalog.happyHourRules = [
      rule,
      ...this.catalog.happyHourRules.filter((r) => r.id !== rule.id),
    ];
    this.saveCatalog();
    this.liveStore.broadcastExternalChange();
    return rule;
  }

  listVouchers() {
    return this.catalog.vouchers;
  }

  upsertVoucher(input: UpsertVoucherInput) {
    const existing = this.catalog.vouchers.find(
      (v) => v.code.toLowerCase() === input.code.trim().toLowerCase(),
    );
    if (existing) {
      existing.title = input.title;
      existing.discountPercent = input.discountPercent ?? null;
      existing.discountAmountVnd = input.discountAmountVnd ?? null;
      existing.minOrderVnd = input.minOrderVnd ?? existing.minOrderVnd;
      existing.coinCost = input.coinCost ?? existing.coinCost;
      this.saveCatalog();
      this.liveStore.broadcastExternalChange();
      return existing;
    }
    const created = {
      id: `vch-${Date.now()}`,
      code: input.code.trim().toUpperCase(),
      title: input.title,
      discountPercent: input.discountPercent ?? null,
      discountAmountVnd: input.discountAmountVnd ?? null,
      minOrderVnd: input.minOrderVnd ?? 0,
      coinCost: input.coinCost ?? 50,
      isActive: true,
    };
    this.catalog.vouchers.unshift(created);
    this.saveCatalog();
    this.liveStore.broadcastExternalChange();
    return created;
  }

  listAvatarBadges(): AvatarBadgeItemDto[] {
    return DEFAULT_AVATAR_BADGES.map((b, i) => ({
      id: `badge-${i + 1}`,
      code: b.code,
      name: b.nameVi,
      description: b.unlockRuleVi,
      iconEmoji: b.emoji,
      unlockCondition: b.unlockRuleVi,
      coinCost: 50 * (i + 1),
      isUnlocked: i < 2,
      isEquipped: i === 0,
    }));
  }

  // ==================== ANALYTICS & REVIEWS (COMPUTED LIVE!) ====================

  getExecutiveDashboard(query: AnalyticsQueryInput): ExecutiveDashboardDto {
    const state = this.liveStore.getStateRef();
    const branchId = query.branchId || null;
    const period: AnalyticsPeriod = query.period || '30D';

    const scopedSpa = branchId
      ? state.spaAppointments.filter((a) => a.branchId === branchId)
      : state.spaAppointments;
    const scopedOrders = branchId
      ? state.orders.filter((o) => o.branchId === branchId)
      : state.orders;
    const scopedMed = branchId
      ? state.medicalRecords.filter((m) => m.branchId === branchId)
      : state.medicalRecords;
    const scopedHotel = branchId
      ? state.hotelSessions.filter((h) => h.branchId === branchId)
      : state.hotelSessions;

    const spaRevenue = scopedSpa.reduce((s, a) => s + a.finalPriceVnd, 0);
    const shopRevenue = scopedOrders.reduce((s, o) => s + o.totalVnd, 0);
    const vetRevenue = scopedMed.length * 420000 + scopedHotel.length * 550000;
    const comboCashflow = this.catalog.comboPackages.reduce((s, c) => s + c.priceVnd, 0);
    const totalRevenueVnd = spaRevenue + shopRevenue + vetRevenue;

    const branchComparison = state.branches
      .filter((b) => !branchId || b.id === branchId)
      .map((b) => {
        const bSpa = state.spaAppointments.filter((a) => a.branchId === b.id);
        const bOrd = state.orders.filter((o) => o.branchId === b.id);
        const bMed = state.medicalRecords.filter((m) => m.branchId === b.id);
        const bHot = state.hotelSessions.filter((h) => h.branchId === b.id);
        const bSpaVnd = bSpa.reduce((s, a) => s + a.finalPriceVnd, 0);
        const bShopVnd = bOrd.reduce((s, o) => s + o.totalVnd, 0);
        const bVetVnd = bMed.length * 420000 + bHot.length * 550000;
        return {
          branchId: b.id,
          branchCode: b.code,
          branchName: b.name,
          totalRevenueVnd: bSpaVnd + bShopVnd + bVetVnd,
          spaVnd: bSpaVnd,
          vetVnd: bVetVnd,
          shopVnd: bShopVnd,
          comboCashflowVnd: Math.round(comboCashflow / Math.max(1, state.branches.length)),
          occupancyPercent: Math.min(96, 48 + bSpa.length * 14),
          avgRating: 4.9,
          completedServices: bSpa.length + bMed.length,
        };
      });

    const staffKpis: StaffKpiItemDto[] = state.users
      .filter(
        (u) =>
          u.role !== UserRole.CUSTOMER &&
          u.role !== UserRole.ADMIN &&
          (!branchId || u.branchId === branchId),
      )
      .map((u) => {
        const branchName =
          state.branches.find((b) => b.id === u.branchId)?.name || 'Toàn chuỗi';
        const handledSpa = state.spaAppointments.filter((a) => a.branchId === u.branchId);
        const handledOrd = state.orders.filter((o) => o.branchId === u.branchId);
        const handledMed = state.medicalRecords.filter((m) => m.branchId === u.branchId);
        const completedAppointments =
          u.role === UserRole.GROOMER
            ? Math.max(1, handledSpa.length)
            : u.role === UserRole.RECEPTIONIST
              ? Math.max(1, handledOrd.length + handledSpa.length)
              : Math.max(1, handledMed.length);
        const revenueGeneratedVnd =
          u.role === UserRole.GROOMER
            ? handledSpa.reduce((s, a) => s + a.finalPriceVnd, 0)
            : u.role === UserRole.RECEPTIONIST
              ? handledOrd.reduce((s, o) => s + o.totalVnd, 0)
              : handledMed.length * 420000;
        const commissionRatePercent =
          u.role === UserRole.GROOMER ? 12 : u.role === UserRole.VET ? 15 : 5;
        return {
          staffProfileId: u.id,
          userId: u.id,
          fullName: u.fullName,
          role: u.role,
          title: u.staffTitle || u.role,
          branchId: u.branchId || 'br-q1',
          branchName,
          specialties: u.specialties,
          completedAppointments,
          revenueGeneratedVnd,
          estimatedCommissionVnd: Math.round((revenueGeneratedVnd * commissionRatePercent) / 100),
          commissionRatePercent,
          ratingAvg: u.ratingAvg ?? 4.9,
          ratingCount: Math.max(1, completedAppointments),
          fiveStarPercent: 95,
          recentHighlightComment: this.catalog.reviews[0]?.comment ?? null,
        };
      });

    const lowStockItems = this.catalog.products
      .filter((p) => p.isLowStock || p.stockQuantity <= p.lowStockThreshold)
      .map((p) => ({
        branchId: branchId || state.branches[0]?.id || 'br-q1',
        branchName:
          (branchId
            ? state.branches.find((b) => b.id === branchId)?.name
            : state.branches[0]?.name) || 'Pawfect Care — Quận 1',
        productId: p.id,
        sku: p.sku,
        productName: p.name,
        quantity: p.stockQuantity,
        lowStockThreshold: p.lowStockThreshold,
      }));

    const todayIso = new Date().toISOString().slice(0, 10);
    return {
      period,
      selectedBranchId: branchId,
      generatedAt: new Date().toISOString(),
      summary: {
        totalRevenueVnd,
        revenueGrowthPercent: 16.4,
        spaRevenueVnd: spaRevenue,
        vetRevenueVnd: vetRevenue,
        shopRevenueVnd: shopRevenue,
        comboUpfrontCashflowVnd: comboCashflow,
        spaSlotOccupancyPercent: Math.min(95, 52 + scopedSpa.length * 10),
        completedAppointmentsCount: scopedSpa.length + scopedMed.length,
        completedOrdersCount: scopedOrders.length,
        averageStarRating: 4.9,
        activeChurnRiskCount: 1,
        lowStockAlertCount: lowStockItems.length,
      },
      pillarBreakdown: [
        {
          pillar: 'SPA',
          labelVi: 'Spa & Grooming',
          revenueVnd: spaRevenue,
          sharePercent: totalRevenueVnd ? Math.round((spaRevenue / totalRevenueVnd) * 100) : 0,
          pastelColorHex: '#FFE5DE',
          accentColorHex: '#FF8A7A',
          iconEmoji: '🫧',
        },
        {
          pillar: 'SHOP',
          labelVi: 'Pet Shop & POS',
          revenueVnd: shopRevenue,
          sharePercent: totalRevenueVnd ? Math.round((shopRevenue / totalRevenueVnd) * 100) : 0,
          pastelColorHex: '#E0F7F4',
          accentColorHex: '#3AAFA9',
          iconEmoji: '🛍️',
        },
        {
          pillar: 'VET',
          labelVi: 'Thú y & Pet Hotel',
          revenueVnd: vetRevenue,
          sharePercent: totalRevenueVnd ? Math.round((vetRevenue / totalRevenueVnd) * 100) : 0,
          pastelColorHex: '#EFE8FF',
          accentColorHex: '#8A6FE8',
          iconEmoji: '🩺',
        },
      ],
      dailyTrend: [
        {
          dateLabel: '3 ngày trước',
          isoDate: new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10),
          spaVnd: Math.round(spaRevenue * 0.2),
          vetVnd: Math.round(vetRevenue * 0.2),
          shopVnd: Math.round(shopRevenue * 0.2),
          totalVnd: Math.round(totalRevenueVnd * 0.2),
        },
        {
          dateLabel: 'Hôm qua',
          isoDate: new Date(Date.now() - 86_400_000).toISOString().slice(0, 10),
          spaVnd: Math.round(spaRevenue * 0.35),
          vetVnd: Math.round(vetRevenue * 0.35),
          shopVnd: Math.round(shopRevenue * 0.35),
          totalVnd: Math.round(totalRevenueVnd * 0.35),
        },
        {
          dateLabel: 'Hôm nay',
          isoDate: todayIso,
          spaVnd: Math.round(spaRevenue * 0.45),
          vetVnd: Math.round(vetRevenue * 0.45),
          shopVnd: Math.round(shopRevenue * 0.45),
          totalVnd: Math.round(totalRevenueVnd * 0.45),
        },
      ],
      branchComparison,
      staffKpis,
      churnRiskCustomers: [
        {
          customerId: 'cust-2',
          fullName: 'Hoàng Gia Bảo',
          phone: '0912345679',
          membershipTier: MembershipTier.SILVER,
          pawCoins: 140,
          petNames: ['Mochi'],
          lastActivityAt: new Date(Date.now() - 52 * 86_400_000).toISOString(),
          daysSinceLastVisit: 52,
          lifetimeSpendVnd: 1250000,
          suggestedWinbackOfferVi: 'Tặng mã SPA50K giảm 50.000đ cho lần tắm kế tiếp của Mochi',
        },
      ],
      topProducts: this.catalog.products.slice(0, 4).map((p, idx) => ({
        productId: p.id,
        sku: p.sku,
        name: p.name,
        categoryName: p.categoryName,
        unitsSold: Math.max(2, scopedOrders.length * 2 + (4 - idx)),
        revenueVnd: p.effectivePriceVnd * Math.max(2, scopedOrders.length + (3 - idx)),
      })),
      lowStockItems,
    };
  }

  exportExecutiveReportCsv(query: AnalyticsQueryInput): string {
    return buildExecutiveAnalyticsCsv(this.getExecutiveDashboard(query));
  }

  listReviews(filters?: { branchId?: string }): ServiceReviewDto[] {
    if (!filters?.branchId) return this.catalog.reviews;
    return this.catalog.reviews.filter((r) => r.branchId === filters.branchId);
  }

  listReviewableAppointments(user: RequestUser): ReviewableAppointmentDto[] {
    const snap = this.liveStore.getSnapshotForViewer(user);
    return snap.spaAppointments.map((a) => ({
      appointmentId: a.id,
      scheduledAt: a.scheduledAt,
      completedAt: a.currentSpaStage === 'READY_SPARKLE' ? a.scheduledAt : null,
      serviceName: a.serviceName,
      serviceCategory: ServiceCategory.SPA_GROOMING,
      branchName: a.branchName,
      petId: a.petId,
      petName: a.petName,
      petSpecies: a.petSpecies,
      staffProfileId: null,
      staffName: a.assignedStaffName || 'Master Groomer',
      staffRole: UserRole.GROOMER,
      staffTitle: 'Master Groomer',
      existingReview: this.catalog.reviews.find((r) => r.appointmentId === a.id) ?? null,
    }));
  }

  createServiceReview(user: RequestUser, input: CreateServiceReviewInput): ServiceReviewDto {
    const snap = this.liveStore.getSnapshotForViewer(user);
    const appt = snap.spaAppointments.find((a) => a.id === input.appointmentId);
    const customerName = this.resolveActorDisplayName(user);
    const review: ServiceReviewDto = {
      id: `rev-${Date.now()}`,
      appointmentId: input.appointmentId,
      serviceName: appt?.serviceName || 'Dịch vụ Spa',
      serviceCategory: ServiceCategory.SPA_GROOMING,
      petId: appt?.petId || 'pet-mochi',
      petName: appt?.petName || 'Thú cưng',
      petSpecies: appt?.petSpecies || PetSpecies.DOG,
      customerId: user.userId,
      customerName,
      staffProfileId: null,
      staffName: appt?.assignedStaffName || 'Đội ngũ Pawfect',
      staffRole: UserRole.GROOMER,
      staffTitle: 'Master Groomer',
      branchId: appt?.branchId || 'br-q1',
      branchName: appt?.branchName || 'Pawfect Care — Quận 1',
      rating: input.rating,
      comment: input.comment ?? null,
      photoUrls: input.photoUrls ?? [],
      createdAt: new Date().toISOString(),
    };
    this.catalog.reviews.unshift(review);
    this.saveCatalog();
    this.liveStore.broadcastExternalChange({
      eventType: 'SERVICE_REVIEW_CREATED',
      title: `⭐ Đánh giá ${input.rating}/5 sao mới từ ${customerName}`,
      body: input.comment || `Khách hàng đánh giá dịch vụ ${review.serviceName}.`,
      rawCategory: 'LOYALTY_REWARD',
      branchId: review.branchId,
      branchName: review.branchName,
      targetUserIds: [],
      targetRoles: [UserRole.ADMIN, UserRole.RECEPTIONIST],
      actorName: customerName,
      actorRole: user.role,
      deepLinkWeb: '/dashboard',
      deepLinkMobile: null,
    });
    return review;
  }

  getNotificationCenter(user: RequestUser): NotificationCenterResponseDto {
    const snap = this.liveStore.getSnapshotForViewer(user);
    return {
      totalCount: snap.notifications.length,
      unreadCount: snap.unreadNotificationCount,
      items: snap.notifications.map((n) => {
        const meta = resolveNotificationCategoryMeta(n.rawCategory);
        return {
          id: n.id,
          rawCategory: n.rawCategory,
          category: meta.category,
          labelVi: meta.labelVi,
          iconEmoji: meta.iconEmoji,
          pastelBgHex: meta.pastelBgHex,
          badgeTextHex: meta.badgeTextHex,
          title: n.title,
          body: n.body,
          isRead: n.isRead,
          createdAt: n.createdAt,
          deepLink: n.deepLinkMobile || n.deepLinkWeb || null,
        };
      }),
    };
  }
}
