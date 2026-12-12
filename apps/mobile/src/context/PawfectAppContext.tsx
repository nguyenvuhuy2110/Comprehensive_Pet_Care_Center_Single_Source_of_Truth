import React, { createContext, useContext, useState } from 'react';
import {
  AllergyCategory,
  AllergySeverity,
  AppointmentStatus,
  AuthTokensResponseDto,
  AuthUserProfileDto,
  AvatarBadgeItemDto,
  BirthdayBoxCardDto,
  BoardingSessionCardDto,
  BUSINESS_RULES,
  CoatLength,
  computeSpaQuoteForPet,
  CoOwnerRole,
  CustomerComboPassCardDto,
  DEFAULT_AVATAR_BADGES,
  GroomingStyleDto,
  GrowthMilestoneItemDto,
  MedicalRecordCardDto,
  MembershipTier,
  NotificationItemDto,
  OrderFulfillmentType,
  PetAgeGroup,
  PetAnnualWrappedDto,
  PetCardDto,
  PetGender,
  PetSpecies,
  PreCheckFlag,
  ProductCategoryType,
  resolveNotificationCategoryMeta,
  ReviewableAppointmentDto,
  ServiceCategory,
  ServiceReviewDto,
  ShopProductCardDto,
  SmartPantryBowlDto,
  SPA_STAGE_TIMELINE,
  SpaAppointmentCardDto,
  SpaServiceCatalogDto,
  SpaStage,
  SymptomTriageFlowDto,
  UserRole,
} from '@pawfect/shared';

const API_BASE = 'http://localhost:4000/api';
const todayStr = new Date().toISOString().slice(0, 10);

const INITIAL_DEMO_PETS: PetCardDto[] = [
  {
    id: 'pet-mochi',
    ownerId: 'cust-1',
    ownerName: 'Phạm Thảo Vy',
    ownerPhone: '0912345678',
    name: 'Mochi',
    species: PetSpecies.DOG,
    breed: 'Toy Poodle',
    gender: PetGender.FEMALE,
    birthDate: '2024-05-15T00:00:00.000Z',
    weightKg: 3.8,
    coatLength: CoatLength.LONG,
    isNeutered: true,
    avatarUrl: null,
    equippedFrameCode: 'PINK_RIBBON_SPA',
    personalityTags: ['Ưa nịnh', 'Thích gãi bụng', 'Mắt long lanh'],
    qrTagCode: 'PAWTAG-MOCHI-001',
    emergencyContactNote: 'Bé dị ứng thịt gà! Xin gọi giúp Ba Mẹ bé nếu bé đi lạc.',
    weightLogs: [
      { id: 'w1', weightKg: 2.9, recordedAt: '2025-12-01T00:00:00.000Z', note: 'Tiêm nhắc' },
      { id: 'w2', weightKg: 3.4, recordedAt: '2026-06-01T00:00:00.000Z', note: 'Tắm hè' },
      { id: 'w3', weightKg: 3.8, recordedAt: '2026-11-15T00:00:00.000Z', note: 'Khỏe mạnh' },
    ],
    allergies: [
      {
        id: 'al-1',
        category: AllergyCategory.FOOD,
        allergenName: 'Thịt gà',
        severity: AllergySeverity.SEVERE,
        reactionNote: 'Mẩn đỏ bụng và ngứa tai.',
      },
    ],
    coOwners: [
      {
        id: 'co-1',
        relationLabel: 'Ba Gia Bảo',
        role: CoOwnerRole.FAMILY_MEMBER,
        inviteCode: 'FAM-MOCHI-DAD',
        acceptedAt: '2026-01-10T00:00:00.000Z',
        memberName: 'Hoàng Gia Bảo',
        memberPhone: '0912345679',
      },
    ],
    unlockedBadges: [{ code: 'PINK_RIBBON_SPA', name: 'Nơ Hồng Thơm Phức', iconEmoji: '🎀' }],
    preferredStyleSummary: 'Teddy Bear Mặt Gấu Bông Tròn • Lưỡi 6mm • Hương Đào Sữa',
  },
  {
    id: 'pet-bo',
    ownerId: 'cust-1',
    ownerName: 'Phạm Thảo Vy',
    ownerPhone: '0912345678',
    name: 'Bơ',
    species: PetSpecies.CAT,
    breed: 'Anh Lông Ngắn',
    gender: PetGender.MALE,
    birthDate: '2023-11-20T00:00:00.000Z',
    weightKg: 4.6,
    coatLength: CoatLength.SHORT,
    isNeutered: true,
    avatarUrl: null,
    equippedFrameCode: 'BRAVE_VACCINE_HERO',
    personalityTags: ['Trầm tính', 'Mê súp Ciao', 'Nằm im khi tắm'],
    qrTagCode: 'PAWTAG-BO-002',
    emergencyContactNote: 'Mèo nhà nhút nhát, xin giữ bé nơi kín gió và gọi giúp chủ.',
    weightLogs: [
      { id: 'wb1', weightKg: 3.9, recordedAt: '2025-11-01T00:00:00.000Z', note: '1 tuổi' },
      { id: 'wb2', weightKg: 4.3, recordedAt: '2026-05-01T00:00:00.000Z', note: 'Triệt sản' },
      { id: 'wb3', weightKg: 4.6, recordedAt: '2026-11-20T00:00:00.000Z', note: 'Tròn ủm' },
    ],
    allergies: [],
    coOwners: [],
    unlockedBadges: [
      { code: 'BRAVE_VACCINE_HERO', name: 'Dũng Sĩ Tiêm Phòng Không Khóc', iconEmoji: '🛡️' },
    ],
    preferredStyleSummary: 'Tắm thảo dược bạc hà & chải lông rụng',
  },
];

export const DEMO_SPA_SERVICES: SpaServiceCatalogDto[] = [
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
      { id: 't5', species: PetSpecies.DOG, minWeightKg: 20, maxWeightKg: 60, priceVnd: 480000, durationMin: 150 },
      { id: 'tc1', species: PetSpecies.CAT, minWeightKg: 0, maxWeightKg: 5, priceVnd: 180000, durationMin: 60 },
      { id: 'tc2', species: PetSpecies.CAT, minWeightKg: 5, maxWeightKg: 15, priceVnd: 240000, durationMin: 75 },
    ],
  },
  {
    id: 'srv-full-groom',
    code: 'SPA-FULL-GROOMING',
    name: 'Trọn Gói Tắm Dưỡng & Cắt Tỉa Tạo Kiểu Hàn Quốc',
    category: ServiceCategory.SPA_GROOMING,
    description: 'Bao gồm Tắm vệ sinh 8 bước + Cắt tỉa tạo form theo Lookbook hoặc công thức riêng.',
    basePriceVnd: 320000,
    baseDurationMin: 120,
    iconEmoji: '✂️',
    priceTiers: [
      { id: 'g1', species: PetSpecies.DOG, minWeightKg: 0, maxWeightKg: 2, priceVnd: 280000, durationMin: 90 },
      { id: 'g2', species: PetSpecies.DOG, minWeightKg: 2, maxWeightKg: 5, priceVnd: 350000, durationMin: 120 },
      { id: 'g3', species: PetSpecies.DOG, minWeightKg: 5, maxWeightKg: 10, priceVnd: 450000, durationMin: 150 },
      { id: 'g4', species: PetSpecies.DOG, minWeightKg: 10, maxWeightKg: 20, priceVnd: 600000, durationMin: 180 },
      { id: 'g5', species: PetSpecies.DOG, minWeightKg: 20, maxWeightKg: 60, priceVnd: 850000, durationMin: 210 },
      { id: 'gc1', species: PetSpecies.CAT, minWeightKg: 0, maxWeightKg: 5, priceVnd: 350000, durationMin: 110 },
      { id: 'gc2', species: PetSpecies.CAT, minWeightKg: 5, maxWeightKg: 15, priceVnd: 440000, durationMin: 140 },
    ],
  },
];

export const DEMO_LOOKBOOK_STYLES: GroomingStyleDto[] = [
  {
    id: 'look-teddy',
    code: 'LOOK-TEDDY-POODLE',
    name: 'Teddy Bear Mặt Gấu Bông Tròn',
    species: PetSpecies.DOG,
    recommendedBreeds: ['Poodle', 'Bichon', 'Maltipoo'],
    imageUrl: '',
    bladeFormulaSummary: 'Thân lưỡi 6mm, bốn chân cắt kéo ống chuông, bo mặt gấu tròn',
    description: 'Kiểu cắt Hàn Quốc giúp bé tròn xoe như gấu bông.',
  },
  {
    id: 'look-corgi',
    code: 'LOOK-CORGI-PEACH',
    name: 'Tỉa Mông Trái Đào Núng Nính',
    species: PetSpecies.DOG,
    recommendedBreeds: ['Corgi', 'Shiba Inu', 'Pomeranian'],
    imageUrl: '',
    bladeFormulaSummary: 'Chải rụng lông 2 lớp, hạ gọn bụng 6mm, tỉa kéo bo tròn mông trái đào',
    description: 'Tôn dáng mông trái đào đáng yêu mà giữ nguyên lớp lông bảo vệ.',
  },
  {
    id: 'look-cat-lion',
    code: 'LOOK-CAT-LION',
    name: 'Tỉa Sư Tử Mát Mẻ (Lion Cut)',
    species: PetSpecies.CAT,
    recommendedBreeds: ['Anh Lông Ngắn/Dài', 'Ba Tư', 'Ragdoll'],
    imageUrl: '',
    bladeFormulaSummary: 'Hạ thân 3mm sạch búi lông, giữ bờm cổ tròn, ủng chân & đuôi hồ lô',
    description: 'Giảm nôn búi lông mùa nóng và giữ bé cực kỳ ngộ nghĩnh.',
  },
];

const INITIAL_ACTIVE_SPA_SESSION: SpaAppointmentCardDto = {
  id: 'appt-mochi-live',
  bookingCode: 'SPA-MOCHI-01',
  branchId: 'br-q1',
  branchName: 'Pawfect Care Quận 1 — Flagship Spa',
  customerId: 'cust-1',
  customerName: 'Phạm Thảo Vy',
  customerPhone: '0912345678',
  petId: 'pet-mochi',
  petName: 'Mochi',
  petSpecies: PetSpecies.DOG,
  petBreed: 'Toy Poodle',
  petWeightKg: 3.8,
  petCoatLength: CoatLength.LONG,
  serviceId: 'srv-full-groom',
  serviceName: 'Trọn Gói Tắm Dưỡng & Cắt Tỉa Tạo Kiểu Hàn Quốc',
  serviceEmoji: '✂️',
  assignedStaffUserId: 'st-3',
  assignedStaffName: 'Cô Lê Ngọc Mai (Master Groomer)',
  groomingStyleName: 'Teddy Bear Mặt Gấu Bông Tròn',
  scheduledAt: new Date().toISOString(),
  estimatedEndAt: new Date(Date.now() + 135 * 60_000).toISOString(),
  estimatedDurationMin: 135,
  status: AppointmentStatus.IN_PROGRESS,
  currentSpaStage: SpaStage.BATHING,
  originalPriceVnd: 385000,
  happyHourDiscountVnd: 58000,
  finalPriceVnd: 327000,
  customerNote: 'Xịt hương Đào sữa nhẹ nhàng cho bé nhé ạ',
  beforeImageUrl: 'before-mochi',
  afterImageUrl: 'after-mochi',
  preCheck: {
    id: 'pc-live-1',
    flags: [PreCheckFlag.NORMAL_HEALTHY, PreCheckFlag.MATTED_FUR],
    photoUrls: [],
    staffNote: 'Lông sau tai bé hơi rối nhẹ, cô Mai sẽ xịt dưỡng gỡ rối êm trước khi tắm nhé!',
    referToVet: false,
    customerConfirmedAt: null,
    createdAt: new Date().toISOString(),
  },
  trackingSteps: [],
  spaReportCard: {
    id: 'rc-demo-1',
    bathCooperationStars: 5,
    dryerBraveryStars: 5,
    scentUsed: 'Đào sữa ngọt ngào (Peach Milk)',
    groomerSweetNote:
      'Hôm nay Mochi nằm im gãi cằm siêu ngoan luôn! Cắt xong tròn xoe như gấu bông Hàn Quốc!',
    roseStampUnlocked: true,
    sharedAt: null,
    createdAt: new Date().toISOString(),
  },
  savedFormula: null,
};

export const DEMO_TRIAGE_FLOWS: SymptomTriageFlowDto[] = [
  {
    id: 'tr-1',
    code: 'TRIAGE-VOMIT-APPETITE',
    symptomCategory: 'Tiêu hóa & Bỏ ăn',
    title: 'Bé bị nôn hoặc bỏ ăn bất thường',
    iconEmoji: '🤢',
    questions: [
      {
        id: 'q1',
        question: 'Trong 12 giờ qua bé nôn bao nhiêu lần và có lẫn máu/vật lạ không?',
        options: [
          { label: 'Chỉ nôn 1 lần chút bọt vàng/búi lông, vẫn chạy nhảy đòi ăn', score: 1 },
          { label: 'Nôn 2–3 lần thức ăn chưa tiêu, bé hơi mệt', score: 3 },
          { label: 'Nôn liên tục, nôn ra máu hoặc nghi ăn nhầm socola/bả/dị vật', score: 10 },
        ],
      },
      {
        id: 'q2',
        question: 'Bé còn uống nước được và bụng có căng cứng đau không?',
        options: [
          { label: 'Uống nước bình thường, bụng mềm mại', score: 0 },
          { label: 'Uống ít nước, nằm ủ rũ một góc', score: 3 },
          { label: 'Bụng chướng căng hoặc lả người, nướu nhợt nhạt', score: 10 },
        ],
      },
    ],
    greenAdvice:
      'Có thể bé chỉ kích ứng dạ dày nhẹ do đói hoặc nôn búi lông. Tạm ngưng đồ ăn 4h (vẫn để nước sạch) rồi chia bữa nhỏ dễ tiêu.',
    yellowAdvice:
      'Bé có dấu hiệu viêm dạ dày ruột cần Bác sĩ kiểm tra trong 12–24h tới để tránh mất nước. Hãy đặt lịch khám sáng mai nhé!',
    redEmergencyAdvice:
      'Nguy cơ tắc ruột, ngộ độc hoặc xuất huyết cấp! Hãy bấm nút Cấp cứu SOS ngay bên dưới để phòng khám chuẩn bị đón bé!',
  },
  {
    id: 'tr-2',
    code: 'TRIAGE-SKIN-EAR',
    symptomCategory: 'Da liễu & Tai mắt',
    title: 'Bé gãi tai liên tục, rụng lông hoặc sưng mặt',
    iconEmoji: '🐾',
    questions: [
      {
        id: 'q1',
        question: 'Biểu hiện hiện tại trên da, tai hoặc khuôn mặt của bé là gì?',
        options: [
          { label: 'Chỉ hơi khô lông nhẹ, không đỏ hay hôi tai', score: 1 },
          { label: 'Tai nhiều ráy nâu đen mùi hôi hoặc da đỏ rụng lông tròn', score: 4 },
          { label: 'Sưng phù mắt/mõm đột ngột kèm thở khò khè (sốc dị ứng cấp)', score: 10 },
        ],
      },
    ],
    greenAdvice: 'Da lông bé chỉ hơi khô nhẹ, bạn có thể đặt lịch Tắm thảo dược dưỡng ẩm cho bé.',
    yellowAdvice:
      'Nghi ngờ viêm tai rận hoặc nấm da. Không tự bôi thuốc người, hãy đặt lịch soi tai/da với Bác sĩ Nam nhé!',
    redEmergencyAdvice:
      'Dấu hiệu sốc phản vệ / phù mạch cấp tính! Bấm nút Cấp cứu SOS đưa bé tới tiêm chống dị ứng ngay!',
  },
];

const INITIAL_MEDICAL_RECORD: MedicalRecordCardDto = {
  id: 'med-mochi-live',
  petId: 'pet-mochi',
  petName: 'Mochi',
  vetName: 'BS. Đỗ Hoàng Nam',
  visitDate: new Date(Date.now() - 3 * 24 * 3600_000).toISOString(),
  weightAtVisitKg: 3.8,
  temperatureC: 38.5,
  symptoms: 'Ngứa tai trái và mẩn đỏ nhẹ vùng bụng.',
  diagnosis: 'Viêm da kích ứng dị ứng thực phẩm nhẹ',
  treatmentNotes: 'Uống thuốc giảm ngứa 5 ngày sau ăn & kiêng tuyệt đối thịt gà.',
  attachmentUrls: [],
  nextFollowUpDate: new Date(Date.now() + 7 * 24 * 3600_000).toISOString(),
  generalAdvice: 'Chuyển sang dùng Hạt Y Tế Thủy Phân Royal Canin Hypoallergenic.',
  recommendedProductIds: ['VET-DOG-DERMA-15KG'],
  todayDoseSchedule: [
    {
      prescriptionItemId: 'pi-1',
      medicineName: 'Apoquel 3.6mg (Giảm ngứa dị ứng da)',
      dosageInstruction: '1/2 viên nén trộn pate sau ăn',
      scheduledDate: todayStr,
      scheduledTime: '08:00',
      isCompleted: true,
      completedByName: 'Ba Gia Bảo',
      completedAt: `${todayStr}T08:05:00.000Z`,
    },
    {
      prescriptionItemId: 'pi-1',
      medicineName: 'Apoquel 3.6mg (Giảm ngứa dị ứng da)',
      dosageInstruction: '1/2 viên nén trộn pate sau ăn',
      scheduledDate: todayStr,
      scheduledTime: '20:00',
      isCompleted: false,
      completedByName: null,
      completedAt: null,
    },
  ],
  followUpCheck: {
    id: 'fu-live-1',
    dueAt: new Date().toISOString(),
    promptQuestion:
      'Sau 3 ngày uống thuốc, vùng da bụng của bé Mochi hôm nay đã bớt đỏ ngứa chưa ạ?',
    ownerReplyNote: null,
    ownerPhotoUrls: [],
    vetFeedbackNote: null,
    repliedAt: null,
  },
};

const INITIAL_HOTEL_SESSION: BoardingSessionCardDto = {
  appointmentId: 'hotel-bo-1',
  bookingCode: 'HTL-BO-88',
  cageCode: 'VIP-02',
  branchName: 'Pawfect Care Thảo Điền — Pet Hotel',
  petId: 'pet-bo',
  petName: 'Bơ',
  petSpecies: PetSpecies.CAT,
  petBreed: 'Anh Lông Ngắn',
  ownerName: 'Phạm Thảo Vy',
  checkInDate: new Date(Date.now() - 24 * 3600_000).toISOString(),
  checkOutDate: new Date(Date.now() + 2 * 24 * 3600_000).toISOString(),
  diaries: [
    {
      id: 'diary-live-1',
      diaryDate: new Date().toISOString(),
      mediaUrl: '/uploads/boarding-diary/bo-playing.mp4',
      appetiteStatus: 'Ăn sạch bát hạt cá hồi & pate tươi ngon lành',
      pottyStatus: 'Đi vệ sinh trong thau cát đậu nành khuôn đẹp',
      moodStatus: 'Nằm phơi bụng thư giãn & chơi cần câu lông vũ rất vui',
      staffCaption: 'Phòng VIP-02 mát 26 độ, trưa nay Bơ quấn các cô đòi gãi cằm suốt thôi ạ!',
    },
  ],
  remoteTreatsSent: [],
};

const DEMO_SHOP_CATALOG: ShopProductCardDto[] = [
  {
    id: 'prd-derma',
    sku: 'VET-DOG-DERMA-15KG',
    slug: 'hat-y-te-viem-da-di-ung-hypoallergenic-1-5kg',
    categorySlug: 'thuc-an-y-te-ke-don',
    categoryName: 'Thức Ăn Y Tế',
    categoryType: ProductCategoryType.VET_PRESCRIPTION_DIET,
    categoryEmoji: '💚',
    name: 'Hạt Y Tế Thủy Phân Hỗ Trợ Viêm Da & Dị Ứng 1.5kg',
    brand: 'Royal Canin Vet Diet',
    description: 'Đạm thủy phân chuyên biệt do BS. Nam chỉ định cho bé dị ứng.',
    priceVnd: 520000,
    salePriceVnd: null,
    effectivePriceVnd: 520000,
    targetSpecies: [PetSpecies.DOG],
    targetAgeGroup: PetAgeGroup.ALL_AGES,
    ingredients: ['Đạm đậu nành thủy phân', 'Omega-3 EPA & DHA'],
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
    categoryName: 'Hạt Khô',
    categoryType: ProductCategoryType.DRY_FOOD,
    categoryEmoji: '🥣',
    name: 'Hạt Cá Hồi Hữu Cơ Mượt Lông Poodle (Không Gà) 2kg',
    brand: 'Natural Core',
    description: 'Thơm ngon bóng lông, hoàn toàn không chứa thịt gà.',
    priceVnd: 395000,
    salePriceVnd: null,
    effectivePriceVnd: 395000,
    targetSpecies: [PetSpecies.DOG],
    targetAgeGroup: PetAgeGroup.ADULT,
    ingredients: ['Cá hồi hữu cơ', 'Khoai lang', 'Hạt lanh'],
    isVetPrescription: false,
    packageWeightGrams: 2000,
    dailyGramPerKg: 22,
    stockQuantity: 12,
    lowStockThreshold: 5,
    isLowStock: false,
  },
  {
    id: 'prd-chicken-danger',
    sku: 'FD-DOG-CHICKEN-2KG',
    slug: 'hat-ga-nuong-rau-cu-cho-cun-2kg',
    categorySlug: 'hat-kho-dinh-duong',
    categoryName: 'Hạt Khô',
    categoryType: ProductCategoryType.DRY_FOOD,
    categoryEmoji: '🥣',
    name: 'Hạt Gà Nướng & Rau Củ Giàu Đạm Cho Cún 2kg',
    brand: 'Royal Canin',
    description: 'Vị thịt gà nướng truyền thống.',
    priceVnd: 380000,
    salePriceVnd: null,
    effectivePriceVnd: 380000,
    targetSpecies: [PetSpecies.DOG],
    targetAgeGroup: PetAgeGroup.ADULT,
    ingredients: ['Thịt gà', 'Mỡ gà', 'Gạo lứt'],
    isVetPrescription: false,
    packageWeightGrams: 2000,
    dailyGramPerKg: 24,
    stockQuantity: 18,
    lowStockThreshold: 5,
    isLowStock: false,
  },
  {
    id: 'prd-cat-indoor',
    sku: 'FD-CAT-INDOOR-2KG',
    slug: 'hat-meo-anh-long-ngan-indoor-2kg',
    categorySlug: 'hat-kho-dinh-duong',
    categoryName: 'Hạt Mèo',
    categoryType: ProductCategoryType.DRY_FOOD,
    categoryEmoji: '🐱',
    name: 'Hạt Mèo Trong Nhà Giảm Mùi & Tiêu Búi Lông 2kg',
    brand: 'Royal Canin Indoor',
    description: 'Công thức tối ưu cho mèo Anh Lông Ngắn sống trong căn hộ.',
    priceVnd: 445000,
    salePriceVnd: null,
    effectivePriceVnd: 445000,
    targetSpecies: [PetSpecies.CAT],
    targetAgeGroup: PetAgeGroup.ADULT,
    ingredients: ['Cá biển', 'Chất xơ tiêu búi lông', 'Taurine'],
    isVetPrescription: false,
    packageWeightGrams: 2000,
    dailyGramPerKg: 14,
    stockQuantity: 16,
    lowStockThreshold: 5,
    isLowStock: false,
  },
  {
    id: 'prd-tofu-peach',
    sku: 'LT-TOFU-PEACH-6L',
    slug: 'cat-dau-nanh-huong-dao-sua-6l',
    categorySlug: 'cat-ve-sinh-huu-co',
    categoryName: 'Cát Hữu Cơ',
    categoryType: ProductCategoryType.CAT_LITTER,
    categoryEmoji: '🌱',
    name: 'Cát Đậu Nành Hữu Cơ Hương Đào Sữa Xả Toilet 6L',
    brand: 'Cature Tofu',
    description: 'Khử mùi tức thì, thơm mùi đào sữa dịu ngọt.',
    priceVnd: 135000,
    salePriceVnd: null,
    effectivePriceVnd: 135000,
    targetSpecies: [PetSpecies.CAT],
    targetAgeGroup: PetAgeGroup.ALL_AGES,
    ingredients: ['Bã đậu nành tự nhiên', 'Hương đào thực phẩm'],
    isVetPrescription: false,
    packageWeightGrams: 2500,
    dailyGramPerKg: 25,
    stockQuantity: 20,
    lowStockThreshold: 5,
    isLowStock: false,
  },
  {
    id: 'prd-duck-toy',
    sku: 'TY-DUCK-SQUEAK',
    slug: 'vit-cao-su-vang-chit-chit-dang-yeu',
    categorySlug: 'do-choi-phu-kien-xinh',
    categoryName: 'Đồ Chơi Xinh',
    categoryType: ProductCategoryType.TOYS,
    categoryEmoji: '🦆',
    name: 'Đồ Chơi Vịt Vàng Chít Chít Cao Su Tự Nhiên An Toàn',
    brand: 'Pawfect Boutique',
    description: 'Đồ chơi gặm vui nhộn cho cả cún và mèo.',
    priceVnd: 55000,
    salePriceVnd: null,
    effectivePriceVnd: 55000,
    targetSpecies: [PetSpecies.DOG, PetSpecies.CAT],
    targetAgeGroup: PetAgeGroup.ALL_AGES,
    ingredients: ['Cao su thiên nhiên không BPA'],
    isVetPrescription: false,
    packageWeightGrams: null,
    dailyGramPerKg: null,
    stockQuantity: 25,
    lowStockThreshold: 5,
    isLowStock: false,
  },
];

const INITIAL_PANTRY_BOWLS: Record<string, SmartPantryBowlDto> = {
  'pet-mochi': {
    id: 'pantry-mochi',
    petId: 'pet-mochi',
    petName: 'Mochi',
    productId: 'prd-salmon',
    productSku: 'FD-DOG-SALMON-2KG',
    productName: 'Hạt Cá Hồi Hữu Cơ Mượt Lông Poodle (Không Gà) 2kg',
    packageWeightGrams: 2000,
    dailyConsumptionGrams: 84,
    purchasedAt: new Date(Date.now() - 20 * 86_400_000).toISOString(),
    estimatedRunOutDate: new Date(Date.now() + 4 * 86_400_000).toISOString(),
    daysLeft: 4,
    fillPercent: 16,
    needsRefillAlert: true,
  },
  'pet-bo': {
    id: 'pantry-bo',
    petId: 'pet-bo',
    petName: 'Bơ',
    productId: 'prd-cat-indoor',
    productSku: 'FD-CAT-INDOOR-2KG',
    productName: 'Hạt Mèo Trong Nhà Giảm Mùi & Tiêu Búi Lông 2kg',
    packageWeightGrams: 2000,
    dailyConsumptionGrams: 64,
    purchasedAt: new Date(Date.now() - 28 * 86_400_000).toISOString(),
    estimatedRunOutDate: new Date(Date.now() + 3 * 86_400_000).toISOString(),
    daysLeft: 3,
    fillPercent: 12,
    needsRefillAlert: true,
  },
};

interface PawfectMobileContextValue {
  user: AuthUserProfileDto | null;
  accessToken: string | null;
  pets: PetCardDto[];
  selectedPet: PetCardDto;
  selectPet: (petId: string) => void;
  spaServices: SpaServiceCatalogDto[];
  lookbookStyles: GroomingStyleDto[];
  activeSpaAppointment: SpaAppointmentCardDto;
  triageFlows: SymptomTriageFlowDto[];
  activeMedicalRecord: MedicalRecordCardDto;
  activeHotelSession: BoardingSessionCardDto;
  vaccinationsList: { id: string; vaccineName: string; administeredAt: string; nextDueAt: string }[];
  shopProducts: ShopProductCardDto[];
  cart: { product: ShopProductCardDto; qty: number }[];
  fulfillmentMode: OrderFulfillmentType;
  setFulfillmentMode: (mode: OrderFulfillmentType) => void;
  activeSmartPantryBowl: SmartPantryBowlDto;
  addToShopCart: (product: ShopProductCardDto) => void;
  clearShopCart: () => void;
  placeShopOrderAndRefillBowl: () => Promise<{ orderCode: string; earnedCoins: number }>;
  oneTapRefillSmartPantry: () => void;
  familyComboPass: CustomerComboPassCardDto;
  lastSlammedStampIdx: number | null;
  slamNextComboStamp: () => string;
  avatarBadgesCatalog: AvatarBadgeItemDto[];
  unlockOrEquipAvatarBadge: (badgeCode: string) => string;
  activeBirthdayBox: BirthdayBoxCardDto;
  unboxBirthdayGift: () => void;
  redeemCoinVoucher: (voucherCode: string, coinCost: number) => string;
  growthTimeline: GrowthMilestoneItemDto[];
  annualWrapped: PetAnnualWrappedDto;
  notifications: NotificationItemDto[];
  unreadNotificationCount: number;
  markNotificationAsRead: (notificationId: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  reviewableAppointments: ReviewableAppointmentDto[];
  submitServiceStarReview: (params: {
    appointmentId: string;
    rating: number;
    comment: string;
    quickTags: string[];
  }) => Promise<{ message: string; bonusCoins: number }>;
  loginCustomer: (identifier: string, password: string) => Promise<void>;
  registerCustomer: (fullName: string, phone: string, password: string) => Promise<void>;
  logoutCustomer: () => void;
  createNewPet: (params: {
    name: string;
    species: PetSpecies;
    breed: string;
    weightKg: number;
    personalityTag?: string;
  }) => Promise<void>;
  logNewWeight: (petId: string, weightKg: number) => Promise<void>;
  addFoodAllergy: (petId: string, allergenName: string) => Promise<void>;
  generateFamilyInviteCode: (petId: string, relationLabel: string) => Promise<string>;
  joinFamilyByInviteCode: (inviteCode: string) => Promise<string>;
  bookNewSpaSession: (params: {
    branchId: string;
    branchName: string;
    serviceId: string;
    groomingStyleId: string | null;
    useSavedFormula: boolean;
    slotTimeLabel: string;
    isHappyHour: boolean;
    groomerName: string;
  }) => Promise<void>;
  confirmSpaPreCheckOneTap: () => Promise<void>;
  cycleLiveSpaStagePreview: () => void;
  shareReportCardAndEarnCoins: () => Promise<string>;
  triggerEmergencySos: (emergencyType: string, symptomSummary: string) => Promise<string>;
  tickFamilyMedicationDose: (
    scheduledTime: string,
  ) => Promise<{ alreadyTaken: boolean; message: string }>;
  replyThreeDayFollowUp: (replyNote: string) => Promise<void>;
  sendRemoteHotelTreat: (treatName: string, priceVnd: number) => Promise<string>;
}

const PawfectMobileContext = createContext<PawfectMobileContextValue | null>(null);

export function PawfectMobileProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserProfileDto | null>({
    id: 'cust-1',
    phone: '0912345678',
    email: 'me.mochi@gmail.com',
    fullName: 'Mẹ Thảo Vy',
    avatarUrl: null,
    role: UserRole.CUSTOMER,
    membershipTier: MembershipTier.GOLD,
    pawCoins: 340,
  });
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [pets, setPets] = useState<PetCardDto[]>(INITIAL_DEMO_PETS);
  const [selectedPetId, setSelectedPetId] = useState<string>(INITIAL_DEMO_PETS[0].id);
  const [activeSpaAppointment, setActiveSpaAppointment] = useState<SpaAppointmentCardDto>(
    INITIAL_ACTIVE_SPA_SESSION,
  );
  const [activeMedicalRecord, setActiveMedicalRecord] =
    useState<MedicalRecordCardDto>(INITIAL_MEDICAL_RECORD);
  const [activeHotelSession, setActiveHotelSession] =
    useState<BoardingSessionCardDto>(INITIAL_HOTEL_SESSION);
  const [cart, setCart] = useState<{ product: ShopProductCardDto; qty: number }[]>([]);
  const [fulfillmentMode, setFulfillmentMode] = useState<OrderFulfillmentType>(
    OrderFulfillmentType.SPA_PICKUP_BUNDLE,
  );
  const [pantryBowlsMap, setPantryBowlsMap] =
    useState<Record<string, SmartPantryBowlDto>>(INITIAL_PANTRY_BOWLS);
  const [familyComboPass, setFamilyComboPass] = useState<CustomerComboPassCardDto>({
    id: 'pass-mochi-01',
    passQrCode: 'STAMP-MOCHI-8899',
    comboName: 'Sổ Tắm Đóng Dấu Chân: Mua 10 Tặng 2 Buổi',
    serviceName: 'Tắm Thảo Dược & Vệ Sinh 8 Bước',
    ownerName: 'Mẹ Thảo Vy & Ba Gia Bảo',
    petId: 'pet-mochi',
    petName: 'Mochi',
    totalSessions: 12,
    usedSessions: 4,
    remainingSessions: 8,
    expiresAt: new Date(Date.now() + 290 * 86_400_000).toISOString(),
    purchasedAt: new Date(Date.now() - 75 * 86_400_000).toISOString(),
    familyCoOwnersAllowed: ['Ba Gia Bảo'],
  });
  const [lastSlammedStampIdx, setLastSlammedStampIdx] = useState<number | null>(null);
  const [claimedBirthdayPets, setClaimedBirthdayPets] = useState<Record<string, boolean>>({});
  const [notifications, setNotifications] = useState<NotificationItemDto[]>(() => {
    const rawSeed = [
      {
        id: 'notif-spa-1',
        title: '🫧 Bé Mochi đang ở Bước 4/5: Cắt tỉa tạo kiểu Teddy!',
        body: 'Master Groomer Khánh Linh đang bo tròn tai gấu cho Mochi. Ba mẹ có thể gom thêm đồ ăn nhận tại quầy (-5%)!',
        rawCategory: 'SPA_PROGRESS',
        deepLink: '/(tabs)/spa-tracker',
        isRead: false,
        createdAt: new Date(Date.now() - 18 * 60_000).toISOString(),
      },
      {
        id: 'notif-med-2',
        title: '💊 Nhắc giờ uống thuốc tối (20:00) của bé Mochi',
        body: 'Cữ sáng 08:05 Ba Gia Bảo đã cho uống rồi. Tối nay còn 1/2 viên bổ da Omega-3 sau bữa ăn nhé!',
        rawCategory: 'MEDICATION',
        deepLink: '/(tabs)/vet-care',
        isRead: false,
        createdAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
      },
      {
        id: 'notif-pantry-3',
        title: '🥣 Bát hạt của bé Lu chỉ còn khoảng 3 ngày!',
        body: 'Hạt Royal Canin Indoor 27 sắp chạm đáy bát Smart Pantry. Chạm để đặt lại 1 chạm không lo đứt bữa.',
        rawCategory: 'SMART_PANTRY',
        deepLink: '/(tabs)/shop',
        isRead: false,
        createdAt: new Date(Date.now() - 7 * 3600_000).toISOString(),
      },
      {
        id: 'notif-vac-4',
        title: '💉 Lịch nhắc tẩy giun định kỳ 3 tháng cho Mochi & Lu',
        body: 'Phác đồ sức khỏe trọn đời nhắc lịch tẩy giun Drontal vào tuần tới tại Pawfect Flagship Quận 1.',
        rawCategory: 'VACCINE_REMINDER',
        deepLink: '/(tabs)/vet-care',
        isRead: true,
        createdAt: new Date(Date.now() - 22 * 3600_000).toISOString(),
      },
      {
        id: 'notif-bday-5',
        title: '🎂 Hộp quà Birthday Pet Box tháng sinh nhật đang rung lắc!',
        body: 'Mở nắp nhận ngay bánh kem ức gà tươi, mũ chóp sinh nhật và Voucher Spa -25% mừng tuổi mới.',
        rawCategory: 'BIRTHDAY_PROMO',
        deepLink: '/(tabs)/loyalty',
        isRead: false,
        createdAt: new Date(Date.now() - 30 * 3600_000).toISOString(),
      },
    ];
    return rawSeed.map((item) => {
      const meta = resolveNotificationCategoryMeta(item.rawCategory);
      return {
        ...item,
        category: meta.category,
        labelVi: meta.labelVi,
        iconEmoji: meta.iconEmoji,
        pastelBgHex: meta.pastelBgHex,
        badgeTextHex: meta.badgeTextHex,
      };
    });
  });

  const [reviewableAppointments, setReviewableAppointments] = useState<ReviewableAppointmentDto[]>([
    {
      appointmentId: 'appt-spa-mochi-done',
      scheduledAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
      completedAt: new Date(Date.now() - 2 * 86_400_000 + 5400_000).toISOString(),
      serviceName: 'Trọn Gói Tắm Dưỡng & Cắt Tỉa Tạo Kiểu Hàn Quốc',
      serviceCategory: ServiceCategory.SPA_GROOMING,
      branchName: 'Pawfect Flagship Quận 1',
      petId: 'pet-mochi',
      petName: 'Mochi',
      petSpecies: PetSpecies.DOG,
      staffProfileId: 'sp-linh',
      staffName: 'Trần Khánh Linh',
      staffRole: UserRole.GROOMER,
      staffTitle: 'Master Groomer Chuẩn Asian Fusion',
      existingReview: null,
    },
    {
      appointmentId: 'appt-vet-lu-done',
      scheduledAt: new Date(Date.now() - 5 * 86_400_000).toISOString(),
      completedAt: new Date(Date.now() - 5 * 86_400_000 + 2700_000).toISOString(),
      serviceName: 'Khám Tổng Quát & Tiêm Phòng Vaccine Đa Giá',
      serviceCategory: ServiceCategory.VET_VACCINE,
      branchName: 'Pawfect Flagship Quận 1',
      petId: 'pet-lu',
      petName: 'Lu',
      petSpecies: PetSpecies.CAT,
      staffProfileId: 'sp-minh',
      staffName: 'BS. Nguyễn Hoàng Minh',
      staffRole: UserRole.VET,
      staffTitle: 'Bác sĩ Trưởng khoa Nội & Da liễu',
      existingReview: null,
    },
  ]);

  const vaccinationsList = [
    {
      id: 'vac-1',
      vaccineName: 'Vaccine Tổng hợp 7 bệnh Vanguard Plus 5L4',
      administeredAt: '2026-05-20T00:00:00.000Z',
      nextDueAt: '2027-05-20T00:00:00.000Z',
    },
    {
      id: 'vac-2',
      vaccineName: 'Vaccine Phòng Dại Rabisin (Merial Pháp)',
      administeredAt: '2026-06-10T00:00:00.000Z',
      nextDueAt: '2027-06-10T00:00:00.000Z',
    },
  ];

  const selectedPet = pets.find((p) => p.id === selectedPetId) || pets[0];

  const loginCustomer = async (identifier: string, password: string) => {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      if (res.ok) {
        const data = (await res.json()) as AuthTokensResponseDto;
        setUser(data.user);
        setAccessToken(data.accessToken);
        return;
      }
    } catch {
      // fallback
    }
    setUser({
      id: 'cust-1',
      phone: identifier,
      email: 'me.mochi@gmail.com',
      fullName: 'Mẹ Thảo Vy',
      avatarUrl: null,
      role: UserRole.CUSTOMER,
      membershipTier: MembershipTier.GOLD,
      pawCoins: 340,
    });
  };

  const registerCustomer = async (fullName: string, phone: string, password: string) => {
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, phone, password }),
      });
      if (res.ok) {
        const data = (await res.json()) as AuthTokensResponseDto;
        setUser(data.user);
        setAccessToken(data.accessToken);
        return;
      }
    } catch {
      // fallback
    }
    setUser({
      id: `cust-${Date.now()}`,
      phone,
      email: null,
      fullName,
      avatarUrl: null,
      role: UserRole.CUSTOMER,
      membershipTier: MembershipTier.MEMBER,
      pawCoins: 50,
    });
  };

  const logoutCustomer = () => {
    setUser(null);
    setAccessToken(null);
  };

  const createNewPet = async (params: {
    name: string;
    species: PetSpecies;
    breed: string;
    weightKg: number;
    personalityTag?: string;
  }) => {
    const localPet: PetCardDto = {
      id: `pet-${Date.now()}`,
      ownerId: user?.id || 'cust-1',
      ownerName: user?.fullName || 'Ba Mẹ Bé',
      ownerPhone: user?.phone || '0912345678',
      name: params.name,
      species: params.species,
      breed: params.breed,
      gender: PetGender.UNKNOWN,
      birthDate: new Date().toISOString(),
      weightKg: params.weightKg,
      coatLength: CoatLength.MEDIUM,
      isNeutered: false,
      avatarUrl: null,
      equippedFrameCode: null,
      personalityTags: params.personalityTag ? [params.personalityTag] : ['Siêu đáng yêu'],
      qrTagCode: `PAWTAG-${params.name.toUpperCase().slice(0, 5)}-${Math.floor(100 + Math.random() * 900)}`,
      emergencyContactNote: null,
      weightLogs: [
        {
          id: `w-${Date.now()}`,
          weightKg: params.weightKg,
          recordedAt: new Date().toISOString(),
          note: 'Khởi tạo hồ sơ',
        },
      ],
      allergies: [],
      coOwners: [],
      unlockedBadges: [],
    };
    setPets((prev) => [localPet, ...prev]);
    setSelectedPetId(localPet.id);
  };

  const logNewWeight = async (petId: string, weightKg: number) => {
    setPets((prev) =>
      prev.map((p) =>
        p.id === petId
          ? {
              ...p,
              weightKg,
              weightLogs: [
                ...p.weightLogs,
                {
                  id: `w-${Date.now()}`,
                  weightKg,
                  recordedAt: new Date().toISOString(),
                  note: 'Cập nhật trên App',
                },
              ],
            }
          : p,
      ),
    );
  };

  const addFoodAllergy = async (petId: string, allergenName: string) => {
    setPets((prev) =>
      prev.map((p) =>
        p.id === petId
          ? {
              ...p,
              allergies: [
                {
                  id: `al-${Date.now()}`,
                  category: AllergyCategory.FOOD,
                  allergenName,
                  severity: AllergySeverity.MODERATE,
                  reactionNote: 'Khai báo từ Mobile App',
                },
                ...p.allergies,
              ],
            }
          : p,
      ),
    );
  };

  const generateFamilyInviteCode = async (
    petId: string,
    relationLabel: string,
  ): Promise<string> => {
    const code = `FAM-${selectedPet.name.toUpperCase().slice(0, 5)}-${Math.floor(1000 + Math.random() * 8999)}`;
    setPets((prev) =>
      prev.map((p) =>
        p.id === petId
          ? {
              ...p,
              coOwners: [
                ...p.coOwners,
                {
                  id: `co-${Date.now()}`,
                  relationLabel,
                  role: CoOwnerRole.FAMILY_MEMBER,
                  inviteCode: code,
                  acceptedAt: null,
                },
              ],
            }
          : p,
      ),
    );
    return code;
  };

  const joinFamilyByInviteCode = async (inviteCode: string): Promise<string> => {
    return `Đã liên kết mã mời gia đình ${inviteCode.toUpperCase()} thành công!`;
  };

  const bookNewSpaSession = async (params: {
    branchId: string;
    branchName: string;
    serviceId: string;
    groomingStyleId: string | null;
    useSavedFormula: boolean;
    slotTimeLabel: string;
    isHappyHour: boolean;
    groomerName: string;
  }) => {
    const service =
      DEMO_SPA_SERVICES.find((s) => s.id === params.serviceId) || DEMO_SPA_SERVICES[0];
    const quote = computeSpaQuoteForPet({
      species: selectedPet.species,
      weightKg: selectedPet.weightKg,
      coatLength: selectedPet.coatLength,
      service,
    });
    const discountVnd = params.isHappyHour
      ? Math.round((quote.quotedPriceVnd * 15) / 100 / 1000) * 1000
      : 0;
    const chosenStyle = DEMO_LOOKBOOK_STYLES.find((st) => st.id === params.groomingStyleId);
    const startIso = new Date(`${todayStr}T${params.slotTimeLabel}:00`).toISOString();

    setActiveSpaAppointment({
      ...INITIAL_ACTIVE_SPA_SESSION,
      id: `appt-${Date.now()}`,
      bookingCode: `SPA-${Math.floor(1000 + Math.random() * 9000)}`,
      branchId: params.branchId,
      branchName: params.branchName,
      petId: selectedPet.id,
      petName: selectedPet.name,
      petSpecies: selectedPet.species,
      petBreed: selectedPet.breed,
      petWeightKg: selectedPet.weightKg,
      petCoatLength: selectedPet.coatLength,
      serviceId: service.id,
      serviceName: service.name,
      serviceEmoji: service.iconEmoji,
      assignedStaffName: params.groomerName,
      groomingStyleName: params.useSavedFormula
        ? selectedPet.preferredStyleSummary || 'Công thức quen thuộc của bé'
        : chosenStyle?.name || null,
      scheduledAt: startIso,
      estimatedDurationMin: quote.estimatedDurationMin,
      originalPriceVnd: quote.quotedPriceVnd,
      happyHourDiscountVnd: discountVnd,
      finalPriceVnd: quote.quotedPriceVnd - discountVnd,
      currentSpaStage: SpaStage.CHECKED_IN,
    });
  };

  const confirmSpaPreCheckOneTap = async () => {
    setActiveSpaAppointment((prev) => ({
      ...prev,
      preCheck: prev.preCheck
        ? { ...prev.preCheck, customerConfirmedAt: new Date().toISOString() }
        : null,
    }));
  };

  const cycleLiveSpaStagePreview = () => {
    setActiveSpaAppointment((prev) => {
      const idx = SPA_STAGE_TIMELINE.findIndex((s) => s.stage === prev.currentSpaStage);
      const nextIdx = (idx + 1) % SPA_STAGE_TIMELINE.length;
      const nextStage = SPA_STAGE_TIMELINE[nextIdx].stage;
      return {
        ...prev,
        currentSpaStage: nextStage,
        status:
          nextStage === SpaStage.READY_SPARKLE
            ? AppointmentStatus.COMPLETED
            : AppointmentStatus.IN_PROGRESS,
      };
    });
  };

  const shareReportCardAndEarnCoins = async (): Promise<string> => {
    if (activeSpaAppointment.spaReportCard?.sharedAt) {
      return 'Bạn đã nhận +15 Paw Coins cho Phiếu Bé Ngoan này rồi nhé!';
    }
    const bonus = BUSINESS_RULES.SOCIAL_SHARE_BONUS_COINS;
    setActiveSpaAppointment((prev) => ({
      ...prev,
      spaReportCard: prev.spaReportCard
        ? { ...prev.spaReportCard, sharedAt: new Date().toISOString() }
        : null,
    }));
    setUser((prev) => (prev ? { ...prev, pawCoins: prev.pawCoins + bonus } : prev));
    return `🎉 Đã chia sẻ Phiếu Bé Ngoan! +${bonus} Paw Coins vừa bay vào ví của Ba Mẹ!`;
  };

  const triggerEmergencySos = async (
    emergencyType: string,
    symptomSummary: string,
  ): Promise<string> => {
    if (accessToken) {
      try {
        await fetch(`${API_BASE}/vet/sos`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            petId: selectedPet.id,
            emergencyType,
            symptomSummary,
            etaMinutes: 10,
          }),
        });
      } catch {
        // fallback
      }
    }
    return `🚑 ĐÃ PHÁT CÒI BÁO ĐỘNG SOS TỚI PAWFECT CARE QUẬN 1! Bác sĩ trực đã nhận hồ sơ dị ứng (${
      selectedPet.allergies.map((a) => a.allergenName).join(', ') || 'Không có'
    }) và mở sẵn bàn cấp cứu chờ bé ${selectedPet.name}!`;
  };

  const tickFamilyMedicationDose = async (
    scheduledTime: string,
  ): Promise<{ alreadyTaken: boolean; message: string }> => {
    const targetDose = activeMedicalRecord.todayDoseSchedule.find(
      (d) => d.scheduledTime === scheduledTime,
    );
    if (targetDose?.isCompleted) {
      return {
        alreadyTaken: true,
        message: `⚠️ Dừng lại nhé! Cữ ${scheduledTime} đã được ${targetDose.completedByName} cho bé uống rồi — không cho uống trùng 2 lần!`,
      };
    }

    const actorName = user?.fullName || 'Mẹ Thảo Vy';
    setActiveMedicalRecord((prev) => ({
      ...prev,
      todayDoseSchedule: prev.todayDoseSchedule.map((d) =>
        d.scheduledTime === scheduledTime
          ? {
              ...d,
              isCompleted: true,
              completedByName: actorName,
              completedAt: new Date().toISOString(),
            }
          : d,
      ),
    }));

    return {
      alreadyTaken: false,
      message: `${actorName} vừa tick hoàn thành cữ ${scheduledTime}. Đã báo ngay sang máy Ba Gia Bảo!`,
    };
  };

  const replyThreeDayFollowUp = async (replyNote: string) => {
    setActiveMedicalRecord((prev) => ({
      ...prev,
      followUpCheck: prev.followUpCheck
        ? {
            ...prev.followUpCheck,
            ownerReplyNote: replyNote,
            repliedAt: new Date().toISOString(),
          }
        : null,
    }));
  };

  const sendRemoteHotelTreat = async (treatName: string, priceVnd: number): Promise<string> => {
    setActiveHotelSession((prev) => ({
      ...prev,
      remoteTreatsSent: [
        { treatName, priceVnd, sentAt: new Date().toISOString() },
        ...prev.remoteTreatsSent,
      ],
    }));
    return `🥫 Đã gửi ngay "${treatName}" vào phòng ${activeHotelSession.cageCode} cho bé ${activeHotelSession.petName}!`;
  };

  const activeSmartPantryBowl: SmartPantryBowlDto =
    pantryBowlsMap[selectedPet.id] || {
      ...INITIAL_PANTRY_BOWLS['pet-mochi'],
      petId: selectedPet.id,
      petName: selectedPet.name,
    };

  const addToShopCart = (product: ShopProductCardDto) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c,
        );
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const clearShopCart = () => setCart([]);

  const oneTapRefillSmartPantry = () => {
    const matchedProd =
      DEMO_SHOP_CATALOG.find((p) => p.id === activeSmartPantryBowl.productId) ||
      DEMO_SHOP_CATALOG[1];
    addToShopCart(matchedProd);
    setPantryBowlsMap((prev) => ({
      ...prev,
      [selectedPet.id]: {
        ...activeSmartPantryBowl,
        daysLeft: 24,
        fillPercent: 100,
        needsRefillAlert: false,
        purchasedAt: new Date().toISOString(),
        estimatedRunOutDate: new Date(Date.now() + 24 * 86_400_000).toISOString(),
      },
    }));
  };

  const placeShopOrderAndRefillBowl = async (): Promise<{
    orderCode: string;
    earnedCoins: number;
  }> => {
    const subtotal = cart.reduce((s, c) => s + c.product.effectivePriceVnd * c.qty, 0);
    const earnedCoins = Math.max(5, Math.floor(subtotal / 10_000));
    const orderCode = `SHP-${Math.floor(1000 + Math.random() * 9000)}`;

    setUser((prev) => (prev ? { ...prev, pawCoins: prev.pawCoins + earnedCoins } : prev));
    const hasDryFoodOrLitter = cart.some((c) => c.product.dailyGramPerKg != null);
    if (hasDryFoodOrLitter) {
      setPantryBowlsMap((prev) => ({
        ...prev,
        [selectedPet.id]: {
          ...activeSmartPantryBowl,
          daysLeft: 25,
          fillPercent: 100,
          needsRefillAlert: false,
          purchasedAt: new Date().toISOString(),
          estimatedRunOutDate: new Date(Date.now() + 25 * 86_400_000).toISOString(),
        },
      }));
    }

    setCart([]);
    return { orderCode, earnedCoins };
  };

  const slamNextComboStamp = (): string => {
    if (familyComboPass.usedSessions >= familyComboPass.totalSessions) {
      setFamilyComboPass((prev) => ({
        ...prev,
        usedSessions: 1,
        remainingSessions: prev.totalSessions - 1,
      }));
      setLastSlammedStampIdx(0);
      return '🔄 Đã mở quyển Sổ tắm mới tinh và đóng dấu buổi đầu tiên!';
    }

    const slammedIdx = familyComboPass.usedSessions;
    const nextUsed = slammedIdx + 1;
    setFamilyComboPass((prev) => ({
      ...prev,
      usedSessions: nextUsed,
      remainingSessions: prev.totalSessions - nextUsed,
    }));
    setLastSlammedStampIdx(slammedIdx);
    return `🐾 CỘP! Đã đóng dấu chân buổi thứ ${nextUsed}/${familyComboPass.totalSessions}!`;
  };

  const avatarBadgesCatalog: AvatarBadgeItemDto[] = DEFAULT_AVATAR_BADGES.map((b, i) => {
    const unlocked =
      selectedPet.unlockedBadges.some((u) => u.code === b.code) || b.code === 'BRAVE_VACCINE_HERO';
    return {
      id: `bdg-${i}`,
      code: b.code,
      name: b.nameVi,
      description: b.unlockRuleVi,
      iconEmoji: b.emoji,
      coinCost: i === 2 ? 120 : 50,
      unlockCondition: b.unlockRuleVi,
      isUnlocked: unlocked,
      isEquipped: selectedPet.equippedFrameCode === b.code,
    };
  });

  const unlockOrEquipAvatarBadge = (badgeCode: string): string => {
    const meta = DEFAULT_AVATAR_BADGES.find((b) => b.code === badgeCode);
    if (!meta) return '';

    const alreadyUnlocked = selectedPet.unlockedBadges.some((u) => u.code === badgeCode);
    if (!alreadyUnlocked) {
      const cost = badgeCode === 'ROYAL_BOSS_CROWN' ? 120 : 50;
      if ((user?.pawCoins ?? 0) < cost) {
        return `⚠️ Cần ${cost} Paw Coins để mở khóa "${meta.nameVi}"!`;
      }
      setUser((prev) => (prev ? { ...prev, pawCoins: prev.pawCoins - cost } : prev));
    }

    setPets((prev) =>
      prev.map((p) =>
        p.id === selectedPet.id
          ? {
              ...p,
              equippedFrameCode: badgeCode,
              unlockedBadges: alreadyUnlocked
                ? [
                    { code: meta.code, name: meta.nameVi, iconEmoji: meta.emoji },
                    ...p.unlockedBadges.filter((u) => u.code !== badgeCode),
                  ]
                : [
                    { code: meta.code, name: meta.nameVi, iconEmoji: meta.emoji },
                    ...p.unlockedBadges,
                  ],
            }
          : p,
      ),
    );
    return `${meta.emoji} Đã gắn phụ kiện "${meta.nameVi}" lên Thẻ Căn Cước 3D của bé ${selectedPet.name}!`;
  };

  const activeBirthdayBox: BirthdayBoxCardDto = {
    id: `bday-${selectedPet.id}`,
    petId: selectedPet.id,
    petName: selectedPet.name,
    petSpecies: selectedPet.species,
    birthYear: 2026,
    boxTitle: `🎂 Hộp Quà Sinh Nhật Thiết Kế Riêng Mừng Tuổi Mới Của ${selectedPet.name}`,
    giftItemsSummary:
      selectedPet.species === PetSpecies.CAT
        ? 'Bánh sinh nhật pate cá hồi tươi + Cá bông nhồi cỏ mèo Catnip + 4 thanh súp CIAO'
        : `Bánh sinh nhật ức vịt không đường + Thú bông Croissant sột soạt (cỡ hàm ${selectedPet.weightKg}kg) + Nơ cổ dự tiệc`,
    specialPriceVnd: 199000,
    freeBonusNote: 'Tặng kèm 1 suất Sục Bồn Sữa Thảo Dược Ozone trị giá 120.000đ!',
    isClaimed: Boolean(claimedBirthdayPets[selectedPet.id]),
    expiresAt: new Date(Date.now() + 21 * 86_400_000).toISOString(),
  };

  const unboxBirthdayGift = () => {
    setClaimedBirthdayPets((prev) => ({ ...prev, [selectedPet.id]: true }));
  };

  const redeemCoinVoucher = (voucherCode: string, coinCost: number): string => {
    if ((user?.pawCoins ?? 0) < coinCost) {
      return `⚠️ Bạn cần ${coinCost} Paw Coins để đổi mã ${voucherCode}!`;
    }
    setUser((prev) => (prev ? { ...prev, pawCoins: prev.pawCoins - coinCost } : prev));
    return `🎁 Đổi thành công mã ưu đãi ${voucherCode}!`;
  };

  const growthTimeline: GrowthMilestoneItemDto[] = [
    ...selectedPet.weightLogs.map((w) => ({
      id: `tl-${w.id}`,
      dateIso: w.recordedAt,
      category: 'WEIGHT' as const,
      titleVi: `Cân nặng đạt ${w.weightKg} kg`,
      subtitleVi: w.note || 'Bé lớn khôn tròn trịa từng tháng',
      emoji: '⚖️',
    })),
    {
      id: 'tl-vac',
      dateIso: '2026-05-20T00:00:00.000Z',
      category: 'BRAVE_VACCINE' as const,
      titleVi: 'Dũng Sĩ Tiêm Phòng Không Khóc Tiếng Nào!',
      subtitleVi: 'Hoàn thành mũi Vaccine định kỳ tại Pawfect Care Quận 1',
      emoji: '🛡️',
    },
    {
      id: 'tl-spa',
      dateIso: '2026-11-28T00:00:00.000Z',
      category: 'SPA_MAKEOVER' as const,
      titleVi: 'Nhận Phiếu Bé Ngoan 5 Sao & Hương Đào Sữa',
      subtitleVi: selectedPet.preferredStyleSummary || 'Thơm phức sạch bông!',
      emoji: '🌸',
    },
  ].sort((a, b) => a.dateIso.localeCompare(b.dateIso));

  const startW = selectedPet.weightLogs[0]?.weightKg ?? selectedPet.weightKg;
  const annualWrapped: PetAnnualWrappedDto = {
    petId: selectedPet.id,
    petName: selectedPet.name,
    species: selectedPet.species,
    breed: selectedPet.breed,
    year: 2026,
    totalSpaVisits: 14,
    startWeightKg: startW,
    currentWeightKg: selectedPet.weightKg,
    weightDeltaKg: Number((selectedPet.weightKg - startW).toFixed(1)),
    vaccinesCompleted: 2,
    totalKibbleKgChomped: selectedPet.species === PetSpecies.CAT ? 16.4 : 18.5,
    favoriteSpaScent: 'Đào sữa ngọt ngào (Peach Milk)',
    bossTitleAwardVi:
      selectedPet.species === PetSpecies.CAT
        ? 'Hoàng Thượng Chăm Đi Spa Nhất Năm 👑'
        : 'Cục Bông Thơm Phức & Dũng Sĩ Ngoan Nhất Tiệm 🏆',
  };

  const unreadNotificationCount = notifications.filter((n) => !n.isRead).length;

  const markNotificationAsRead = async (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n)),
    );
    if (accessToken) {
      try {
        await fetch(`${API_BASE}/analytics/notifications/${notificationId}/read`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${accessToken}` },
        });
      } catch {
        // Offline-friendly
      }
    }
  };

  const markAllNotificationsAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (accessToken) {
      try {
        await fetch(`${API_BASE}/analytics/notifications/read-all`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${accessToken}` },
        });
      } catch {
        // Offline-friendly
      }
    }
  };

  const submitServiceStarReview = async (params: {
    appointmentId: string;
    rating: number;
    comment: string;
    quickTags: string[];
  }): Promise<{ message: string; bonusCoins: number }> => {
    const target = reviewableAppointments.find((a) => a.appointmentId === params.appointmentId);
    if (!target) {
      throw new Error('Không tìm thấy lịch hẹn dịch vụ để đánh giá.');
    }
    if (target.existingReview) {
      throw new Error('Mỗi lịch hẹn hoàn tất chỉ được gửi đánh giá 1 lần duy nhất.');
    }

    if (accessToken) {
      try {
        const res = await fetch(`${API_BASE}/analytics/reviews`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            appointmentId: params.appointmentId,
            rating: params.rating,
            comment: params.comment,
            quickTags: params.quickTags,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            review: ServiceReviewDto;
            bonusCoinsEarned: number;
            newPawCoinsBalance: number;
          };
          setReviewableAppointments((prev) =>
            prev.map((a) =>
              a.appointmentId === params.appointmentId ? { ...a, existingReview: data.review } : a,
            ),
          );
          setUser((u) => (u ? { ...u, pawCoins: data.newPawCoinsBalance } : u));
          return {
            message: `Cảm ơn bạn đã chấm ${params.rating}⭐ cho ${target.staffName}! Ví đã cộng +${data.bonusCoinsEarned} Paw Coins 🦴`,
            bonusCoins: data.bonusCoinsEarned,
          };
        }
      } catch {
        // Fallback to local state update
      }
    }

    const tagPrefix = params.quickTags.length > 0 ? `[${params.quickTags.join(' • ')}] ` : '';
    const mergedComment = `${tagPrefix}${params.comment.trim()}`.trim() || null;
    const bonusCoins = 5;
    const createdReview: ServiceReviewDto = {
      id: `rev-${Date.now()}`,
      appointmentId: target.appointmentId,
      serviceName: target.serviceName,
      serviceCategory: target.serviceCategory,
      petId: target.petId,
      petName: target.petName,
      petSpecies: target.petSpecies,
      customerId: user?.id || 'cust-1',
      customerName: user?.fullName || 'Ba Mẹ Bé',
      staffProfileId: target.staffProfileId,
      staffName: target.staffName,
      staffRole: target.staffRole,
      staffTitle: target.staffTitle,
      branchId: 'br-q1',
      branchName: target.branchName,
      rating: params.rating,
      comment: mergedComment,
      photoUrls: [],
      createdAt: new Date().toISOString(),
    };

    setReviewableAppointments((prev) =>
      prev.map((a) =>
        a.appointmentId === params.appointmentId ? { ...a, existingReview: createdReview } : a,
      ),
    );
    setUser((u) => (u ? { ...u, pawCoins: u.pawCoins + bonusCoins } : u));

    const meta = resolveNotificationCategoryMeta('BIRTHDAY_PROMO');
    setNotifications((prev) => [
      {
        id: `notif-rev-${Date.now()}`,
        title: `🌟 Đã cộng +${bonusCoins} Paw Coins cảm ơn đánh giá ${params.rating}⭐!`,
        body: `Nhận xét của gia đình cho ${target.staffName} (ca bé ${target.petName}) đã được ghi nhận vào bảng KPI minh bạch.`,
        category: meta.category,
        rawCategory: 'BIRTHDAY_PROMO',
        labelVi: meta.labelVi,
        iconEmoji: meta.iconEmoji,
        pastelBgHex: meta.pastelBgHex,
        badgeTextHex: meta.badgeTextHex,
        deepLink: '/(tabs)/loyalty',
        isRead: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);

    return {
      message: `Cảm ơn gia đình đã chấm ${params.rating}⭐ cho ${target.staffName}! Ví đã cộng +${bonusCoins} Paw Coins 🦴`,
      bonusCoins,
    };
  };

  return (
    <PawfectMobileContext.Provider
      value={{
        user,
        accessToken,
        pets,
        selectedPet,
        selectPet: setSelectedPetId,
        spaServices: DEMO_SPA_SERVICES,
        lookbookStyles: DEMO_LOOKBOOK_STYLES,
        activeSpaAppointment,
        triageFlows: DEMO_TRIAGE_FLOWS,
        activeMedicalRecord,
        activeHotelSession,
        vaccinationsList,
        shopProducts: DEMO_SHOP_CATALOG,
        cart,
        fulfillmentMode,
        setFulfillmentMode,
        activeSmartPantryBowl,
        addToShopCart,
        clearShopCart,
        placeShopOrderAndRefillBowl,
        oneTapRefillSmartPantry,
        familyComboPass,
        lastSlammedStampIdx,
        slamNextComboStamp,
        avatarBadgesCatalog,
        unlockOrEquipAvatarBadge,
        activeBirthdayBox,
        unboxBirthdayGift,
        redeemCoinVoucher,
        growthTimeline,
        annualWrapped,
        notifications,
        unreadNotificationCount,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        reviewableAppointments,
        submitServiceStarReview,
        loginCustomer,
        registerCustomer,
        logoutCustomer,
        createNewPet,
        logNewWeight,
        addFoodAllergy,
        generateFamilyInviteCode,
        joinFamilyByInviteCode,
        bookNewSpaSession,
        confirmSpaPreCheckOneTap,
        cycleLiveSpaStagePreview,
        shareReportCardAndEarnCoins,
        triggerEmergencySos,
        tickFamilyMedicationDose,
        replyThreeDayFollowUp,
        sendRemoteHotelTreat,
      }}
    >
      {children}
    </PawfectMobileContext.Provider>
  );
}

export function usePawfectMobile() {
  const ctx = useContext(PawfectMobileContext);
  if (!ctx) {
    throw new Error('usePawfectMobile must be used inside PawfectMobileProvider');
  }
  return ctx;
}
