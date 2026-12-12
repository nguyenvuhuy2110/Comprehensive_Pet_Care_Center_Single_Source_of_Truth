import {
  AllergyCategory,
  AllergySeverity,
  CoatLength,
  CoOwnerRole,
  MembershipTier,
  PetAgeGroup,
  PetGender,
  PetSpecies,
  PrismaClient,
  ProductCategoryType,
  ServiceCategory,
  UserRole,
} from '@prisma/client';
import { randomBytes, scryptSync } from 'crypto';

const prisma = new PrismaClient();

/**
 * Mã hóa mật khẩu chuẩn scrypt kèm muối 16-byte ngẫu nhiên an toàn cho Production
 */
function demoHash(plain: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(plain, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

async function main(): Promise<void> {
  console.log('🐾 Đang nạp dữ liệu mẫu Tiếng Việt cho Pawfect Care Center...');

  // 1. CHI NHÁNH MẪU (2 CƠ SỞ)
  const branchQ1 = await prisma.branch.upsert({
    where: { code: 'PAW-Q1' },
    update: {},
    create: {
      code: 'PAW-Q1',
      name: 'Pawfect Care Quận 1 — Flagship Spa & Vet Clinic',
      phone: '0901234567',
      email: 'quan1@pawfectcare.vn',
      address: '128 Nguyễn Thị Minh Khai, Phường Võ Thị Sáu, Quận 1',
      city: 'TP. Hồ Chí Minh',
      latitude: 10.7769,
      longitude: 106.6915,
      openTime: '08:30',
      closeTime: '20:30',
      maxBathTubs: 5,
      maxGroomingTables: 5,
      maxVetRooms: 2,
      maxHotelCages: 16,
    },
  });

  const branchThaoDien = await prisma.branch.upsert({
    where: { code: 'PAW-TD' },
    update: {},
    create: {
      code: 'PAW-TD',
      name: 'Pawfect Care Thảo Điền — Pet Boutique & Hotel',
      phone: '0901234888',
      email: 'thaodien@pawfectcare.vn',
      address: '45 Xuân Thủy, Phường Thảo Điền, TP. Thủ Đức',
      city: 'TP. Hồ Chí Minh',
      latitude: 10.8031,
      longitude: 106.7336,
      openTime: '08:30',
      closeTime: '21:00',
      maxBathTubs: 4,
      maxGroomingTables: 4,
      maxVetRooms: 2,
      maxHotelCages: 24,
    },
  });

  // 2. TÀI KHOẢN ĐỦ 5 VAI TRÒ + ĐỒNG SỞ HỮU GIA ĐÌNH
  const adminUser = await prisma.user.upsert({
    where: { phone: '0900000001' },
    update: {},
    create: {
      phone: '0900000001',
      email: 'admin@pawfectcare.vn',
      passwordHash: demoHash('Pawfect@123'),
      fullName: 'Nguyễn Minh Quân (Chủ Chuỗi)',
      role: UserRole.ADMIN,
      membershipTier: MembershipTier.DIAMOND,
    },
  });

  await prisma.user.upsert({
    where: { phone: '0900000002' },
    update: {},
    create: {
      phone: '0900000002',
      email: 'letan@pawfectcare.vn',
      passwordHash: demoHash('Pawfect@123'),
      fullName: 'Trần Khánh Linh (Lễ Tân Quận 1)',
      role: UserRole.RECEPTIONIST,
      staffProfile: {
        create: {
          branchId: branchQ1.id,
          title: 'Trưởng quầy Lễ tân & Thu ngân POS',
          specialties: ['Điều phối lịch hẹn', 'POS VietQR', 'Chăm sóc khách hàng VIP'],
        },
      },
    },
  });

  const groomerUser = await prisma.user.upsert({
    where: { phone: '0900000003' },
    update: {},
    create: {
      phone: '0900000003',
      email: 'groomer.mai@pawfectcare.vn',
      passwordHash: demoHash('Pawfect@123'),
      fullName: 'Lê Ngọc Mai (Master Groomer)',
      role: UserRole.GROOMER,
      staffProfile: {
        create: {
          branchId: branchQ1.id,
          title: 'Master Pet Stylist (Chứng chỉ Hàn Quốc)',
          specialties: ['Teddy Bear Poodle', 'Tỉa kéo tay Bichon', 'Spa mèo không gây stress'],
          bio: '6 năm kinh nghiệm tạo kiểu thú cưng phong cách Hàn Quốc nhẹ nhàng, nâng niu từng bé.',
          ratingAvg: 4.95,
          ratingCount: 128,
        },
      },
    },
  });

  await prisma.user.upsert({
    where: { phone: '0900000004' },
    update: {},
    create: {
      phone: '0900000004',
      email: 'bs.nam@pawfectcare.vn',
      passwordHash: demoHash('Pawfect@123'),
      fullName: 'BS. Đỗ Hoàng Nam',
      role: UserRole.VET,
      staffProfile: {
        create: {
          branchId: branchQ1.id,
          title: 'Bác sĩ Thú y Chuyên khoa Nội & Da liễu',
          specialties: ['Nội khoa tiểu động vật', 'Da liễu & Dị ứng', 'Siêu âm & Cấp cứu'],
          bio: 'Tận tâm thăm khám và đồng hành cùng sức khỏe trọn đời của các bé cún, mèo.',
          ratingAvg: 4.98,
          ratingCount: 215,
        },
      },
    },
  });

  const momCustomer = await prisma.user.upsert({
    where: { phone: '0912345678' },
    update: {},
    create: {
      phone: '0912345678',
      email: 'me.mochi@gmail.com',
      passwordHash: demoHash('Khachhang@123'),
      fullName: 'Phạm Thảo Vy (Mẹ Mochi & Bơ)',
      role: UserRole.CUSTOMER,
      membershipTier: MembershipTier.GOLD,
      pawCoins: 340,
      defaultBranchId: branchQ1.id,
      savedAddresses: {
        create: [
          {
            label: 'Nhà riêng',
            recipientName: 'Phạm Thảo Vy',
            recipientPhone: '0912345678',
            fullAddress: 'Căn hộ B18-06, Vinhomes Golden River, Số 2 Tôn Đức Thắng',
            wardDistrict: 'Phường Bến Nghé, Quận 1',
            city: 'TP. Hồ Chí Minh',
            note: 'Gửi sảnh lễ tân tòa Aqua 2 giúp mình nhé',
            isDefault: true,
          },
          {
            label: 'Công ty',
            recipientName: 'Thảo Vy',
            recipientPhone: '0912345678',
            fullAddress: 'Tầng 12, Tòa nhà Saigon Centre, 65 Lê Lợi',
            wardDistrict: 'Phường Bến Nghé, Quận 1',
            city: 'TP. Hồ Chí Minh',
            isDefault: false,
          },
        ],
      },
    },
  });

  const dadCoOwner = await prisma.user.upsert({
    where: { phone: '0912345679' },
    update: {},
    create: {
      phone: '0912345679',
      email: 'ba.mochi@gmail.com',
      passwordHash: demoHash('Khachhang@123'),
      fullName: 'Hoàng Gia Bảo (Ba Mochi & Bơ)',
      role: UserRole.CUSTOMER,
      membershipTier: MembershipTier.SILVER,
      pawCoins: 120,
    },
  });

  // 3. HUY HIỆU & KHUNG AVATAR DŨNG SĨ THÚ CƯNG
  const badgeVaccine = await prisma.avatarBadgeCatalog.upsert({
    where: { code: 'BRAVE_VACCINE_HERO' },
    update: {},
    create: {
      code: 'BRAVE_VACCINE_HERO',
      name: 'Dũng Sĩ Tiêm Phòng Không Khóc',
      description: 'Trao tặng cho bé hoàn thành mũi tiêm chủng định kỳ đúng hẹn!',
      iconEmoji: '🛡️',
      coinCost: 0,
      unlockCondition: 'Tiêm phòng đúng hẹn tại Pawfect Care',
    },
  });

  const badgePinkRibbon = await prisma.avatarBadgeCatalog.upsert({
    where: { code: 'PINK_RIBBON_SPA' },
    update: {},
    create: {
      code: 'PINK_RIBBON_SPA',
      name: 'Nơ Hồng Thơm Phức',
      description: 'Khung avatar nơ hồng dành cho bé ngoan đạt 5 sao khi tắm Spa!',
      iconEmoji: '🎀',
      coinCost: 50,
      unlockCondition: 'Đạt 3 Phiếu Bé Ngoan 5 sao hoặc đổi 50 Paw Coins',
    },
  });

  await prisma.avatarBadgeCatalog.upsert({
    where: { code: 'ROYAL_BOSS_CROWN' },
    update: {},
    create: {
      code: 'ROYAL_BOSS_CROWN',
      name: 'Vương Miện Boss VIP',
      description: 'Khung vương miện lấp lánh dành cho Boss sở hữu Sổ tắm Combo!',
      iconEmoji: '👑',
      coinCost: 150,
      unlockCondition: 'Mua Sổ tắm Combo hoặc đạt hạng Vàng trở lên',
    },
  });

  // 4. THƯ VIỆN MẪU LÔNG LOOKBOOK
  const styleTeddy = await prisma.groomingStyle.upsert({
    where: { code: 'LOOK-TEDDY-POODLE' },
    update: {},
    create: {
      code: 'LOOK-TEDDY-POODLE',
      name: 'Teddy Bear Mặt Gấu Bông Tròn',
      species: PetSpecies.DOG,
      recommendedBreeds: ['Poodle', 'Bichon Frise', 'Maltipoo'],
      imageUrl: '/uploads/lookbook/teddy-bear-poodle.jpg',
      bladeFormulaSummary: 'Thân lưỡi 6mm, bốn chân cắt kéo ống chuông, bo mặt gấu tròn để tai bông',
      description: 'Kiểu cắt quốc dân giúp bé Poodle tròn xoe như gấu bông Hàn Quốc.',
    },
  });

  await prisma.groomingStyle.upsert({
    where: { code: 'LOOK-CORGI-PEACH' },
    update: {},
    create: {
      code: 'LOOK-CORGI-PEACH',
      name: 'Tỉa Mông Trái Đào Corgi',
      species: PetSpecies.DOG,
      recommendedBreeds: ['Pembroke Welsh Corgi', 'Shiba Inu'],
      imageUrl: '/uploads/lookbook/corgi-peach-butt.jpg',
      bladeFormulaSummary: 'Chải rụng lông chết 2 lớp, hạ gọn bụng 6mm, tỉa kéo bo tròn mông trái đào',
      description: 'Giữ nguyên lớp lông bảo vệ tự nhiên và tôn dáng mông trái đào núng nính.',
    },
  });

  await prisma.groomingStyle.upsert({
    where: { code: 'LOOK-CAT-LION' },
    update: {},
    create: {
      code: 'LOOK-CAT-LION',
      name: 'Tỉa Sư Tử Mát Mẻ Cho Mèo (Lion Cut)',
      species: PetSpecies.CAT,
      recommendedBreeds: ['Anh Lông Dài', 'Ba Tư', 'Ragdoll', 'Munchkin'],
      imageUrl: '/uploads/lookbook/cat-lion-cut.jpg',
      bladeFormulaSummary: 'Hạ thân 3mm sạch búi lông rối, giữ bờm cổ tròn, ủng chân và chỏm đuôi hồ lô',
      description: 'Giảm hoàn toàn tình trạng nôn búi lông mùa nóng mà vẫn cực kỳ đáng yêu.',
    },
  });

  // 5. HỒ SƠ THÚ CƯNG MẪU (PET ID + ĐỒNG SỞ HỮU + DỊ ỨNG + GHI CHÚ NỘI BỘ)
  const petMochi = await prisma.pet.upsert({
    where: { qrTagCode: 'PAWTAG-MOCHI-001' },
    update: {},
    create: {
      ownerId: momCustomer.id,
      name: 'Mochi',
      species: PetSpecies.DOG,
      breed: 'Toy Poodle',
      gender: PetGender.FEMALE,
      birthDate: new Date('2024-05-15T00:00:00.000Z'),
      weightKg: 3.8,
      coatLength: CoatLength.LONG,
      isNeutered: true,
      equippedFrameCode: 'PINK_RIBBON_SPA',
      personalityTags: ['Ưa nịnh', 'Thích gãi bụng', 'Hơi sợ tiếng sấy to'],
      qrTagCode: 'PAWTAG-MOCHI-001',
      emergencyContactNote: 'Bé bị dị ứng thịt gà. Nếu nhặt được bé xin gọi giúp ba mẹ bé, gia đình hậu tạ!',
    },
  });

  const petBo = await prisma.pet.upsert({
    where: { qrTagCode: 'PAWTAG-BO-002' },
    update: {},
    create: {
      ownerId: momCustomer.id,
      name: 'Bơ',
      species: PetSpecies.CAT,
      breed: 'Anh Lông Ngắn (British Shorthair)',
      gender: PetGender.MALE,
      birthDate: new Date('2023-11-20T00:00:00.000Z'),
      weightKg: 4.6,
      coatLength: CoatLength.SHORT,
      isNeutered: true,
      equippedFrameCode: 'BRAVE_VACCINE_HERO',
      personalityTags: ['Trầm tính', 'Mê súp thưởng Ciao', 'Nằm im khi tắm'],
      qrTagCode: 'PAWTAG-BO-002',
      emergencyContactNote: 'Bé mèo nhà nhút nhát, xin giữ bé trong phòng kín và bấm gửi vị trí GPS giúp chủ.',
    },
  });

  // Đồng sở hữu "Ba Mẹ Cùng Chăm"
  await prisma.petCoOwner.upsert({
    where: { inviteCode: 'FAM-MOCHI-DAD' },
    update: {},
    create: {
      petId: petMochi.id,
      userId: dadCoOwner.id,
      relationLabel: 'Ba Gia Bảo',
      role: CoOwnerRole.FAMILY_MEMBER,
      inviteCode: 'FAM-MOCHI-DAD',
      acceptedAt: new Date(),
    },
  });

  // Dị ứng thịt gà của bé Mochi & Công thức cắt riêng & Ghi chú nội bộ
  const existingAllergies = await prisma.petAllergy.count({ where: { petId: petMochi.id } });
  if (existingAllergies === 0) {
    await prisma.petAllergy.create({
      data: {
        petId: petMochi.id,
        category: AllergyCategory.FOOD,
        allergenName: 'Thịt gà',
        severity: AllergySeverity.SEVERE,
        reactionNote: 'Ăn hạt hoặc pate có thịt gà sẽ bị mẩn đỏ bụng và gãi tai nhiều.',
      },
    });

    await prisma.petWeightLog.createMany({
      data: [
        { petId: petMochi.id, weightKg: 2.9, recordedAt: new Date('2025-12-01'), note: 'Đợt tiêm nhắc' },
        { petId: petMochi.id, weightKg: 3.4, recordedAt: new Date('2026-06-01'), note: 'Đi tắm hè' },
        { petId: petMochi.id, weightKg: 3.8, recordedAt: new Date('2026-11-15'), note: 'Lông dày khỏe đẹp' },
      ],
    });

    await prisma.petInternalNote.create({
      data: {
        petId: petMochi.id,
        authorId: groomerUser.id,
        warningTag: 'Sợ tiếng máy sấy mạnh',
        content: 'Bật máy sấy nấc nhẹ nhất ở vùng đầu và đeo chụp tai chống ồn thì Mochi nằm rất ngoan!',
        isPinned: true,
      },
    });
  }

  await prisma.petGroomingFormula.upsert({
    where: { petId: petMochi.id },
    update: {},
    create: {
      petId: petMochi.id,
      preferredStyleId: styleTeddy.id,
      backBladeMm: 'Lưỡi 6mm chừa độ phồng',
      bellyBladeMm: 'Vệ sinh gọn 3mm',
      legsScissorNote: 'Cắt kéo tay ống chuông vừa phải, bo tròn bàn chân',
      faceTailNote: 'Mặt Teddy tròn má phính, đuôi cục bông tròn',
      preferredScent: 'Đào sữa ngọt ngào (Peach Milk)',
      updatedByStaffName: groomerUser.fullName,
    },
  });

  await prisma.petAchievementBadge.upsert({
    where: { petId_badgeId: { petId: petMochi.id, badgeId: badgePinkRibbon.id } },
    update: {},
    create: { petId: petMochi.id, badgeId: badgePinkRibbon.id },
  });

  await prisma.petAchievementBadge.upsert({
    where: { petId_badgeId: { petId: petBo.id, badgeId: badgeVaccine.id } },
    update: {},
    create: { petId: petBo.id, badgeId: badgeVaccine.id },
  });

  // 6. DỊCH VỤ SPA, BẢNG GIÁ 5 MỨC CÂN NẶNG, HAPPY HOUR & SỔ TẮM COMBO
  const bathService = await prisma.serviceCatalog.upsert({
    where: { code: 'SPA-HERBAL-BATH' },
    update: {},
    create: {
      code: 'SPA-HERBAL-BATH',
      name: 'Tắm Thảo Dược & Vệ Sinh 8 Bước Toàn Diện',
      category: ServiceCategory.SPA_BATH,
      description: 'Tắm 2 nước thảo dược thiên nhiên, vắt tuyến hôi, vệ sinh tai, cắt mài móng, cạo bàn chân & xịt dưỡng.',
      basePriceVnd: 150000,
      baseDurationMin: 60,
      iconEmoji: '🫧',
    },
  });

  const fullGroomService = await prisma.serviceCatalog.upsert({
    where: { code: 'SPA-FULL-GROOMING' },
    update: {},
    create: {
      code: 'SPA-FULL-GROOMING',
      name: 'Trọn Gói Tắm Dưỡng & Cắt Tỉa Tạo Kiểu Hàn Quốc',
      category: ServiceCategory.SPA_GROOMING,
      description: 'Bao gồm trọn gói Tắm vệ sinh 8 bước + Cắt tỉa tạo form theo Lookbook hoặc công thức riêng của bé.',
      basePriceVnd: 320000,
      baseDurationMin: 120,
      iconEmoji: '✂️',
    },
  });

  await prisma.serviceCatalog.upsert({
    where: { code: 'VET-GENERAL-CHECK' },
    update: {},
    create: {
      code: 'VET-GENERAL-CHECK',
      name: 'Khám Sức Khỏe Tổng Quát & Tư Vấn Dinh Dưỡng',
      category: ServiceCategory.VET_CONSULT,
      description: 'Khám lâm sàng tim phổi, da lông, răng miệng, tai mắt và cập nhật sổ sức khỏe điện tử.',
      basePriceVnd: 150000,
      baseDurationMin: 30,
      iconEmoji: '🩺',
    },
  });

  await prisma.serviceCatalog.upsert({
    where: { code: 'HOTEL-VIP-ROOM' },
    update: {},
    create: {
      code: 'HOTEL-VIP-ROOM',
      name: 'Phòng Lưu Trú Pet Hotel Máy Lạnh 24/7 (Kèm Nhật Ký Video)',
      category: ServiceCategory.PET_HOTEL,
      description: 'Phòng riêng khử khuẩn UV, 2 bữa chính + giờ vận động sân chơi & gửi clip nhật ký mỗi ngày.',
      basePriceVnd: 250000,
      baseDurationMin: 1440,
      iconEmoji: '🏡',
    },
  });

  const existingTiers = await prisma.servicePriceTier.count({ where: { serviceId: bathService.id } });
  if (existingTiers === 0) {
    const weightBrackets = [
      { min: 0, max: 2, bathPrice: 140000, bathMin: 45, groomPrice: 280000, groomMin: 90 },
      { min: 2, max: 5, bathPrice: 180000, bathMin: 60, groomPrice: 350000, groomMin: 120 },
      { min: 5, max: 10, bathPrice: 240000, bathMin: 75, groomPrice: 450000, groomMin: 150 },
      { min: 10, max: 20, bathPrice: 330000, bathMin: 105, groomPrice: 600000, groomMin: 180 },
      { min: 20, max: 60, bathPrice: 480000, bathMin: 150, groomPrice: 850000, groomMin: 210 },
    ];

    for (const species of [PetSpecies.DOG, PetSpecies.CAT]) {
      for (const b of weightBrackets) {
        await prisma.servicePriceTier.createMany({
          data: [
            {
              serviceId: bathService.id,
              species,
              minWeightKg: b.min,
              maxWeightKg: b.max,
              priceVnd: b.bathPrice,
              durationMin: b.bathMin,
            },
            {
              serviceId: fullGroomService.id,
              species,
              minWeightKg: b.min,
              maxWeightKg: b.max,
              priceVnd: b.groomPrice,
              durationMin: b.groomMin,
            },
          ],
        });
      }
    }
  }

  // Khung giờ vàng Happy Hour & Sổ tắm điện tử Combo 10 tặng 2
  const existingHappyHour = await prisma.happyHourRule.count();
  if (existingHappyHour === 0) {
    await prisma.happyHourRule.create({
      data: {
        name: 'Khung Giờ Vàng Thảnh Thơi (Thứ 3 – Thứ 5)',
        daysOfWeek: [2, 3, 4],
        startTime: '09:00',
        endTime: '14:00',
        discountPercent: 15,
        appliesToCategories: [ServiceCategory.SPA_BATH, ServiceCategory.SPA_GROOMING],
      },
    });
  }

  await prisma.comboPackage.upsert({
    where: { code: 'COMBO-BATH-10PLUS2' },
    update: {},
    create: {
      code: 'COMBO-BATH-10PLUS2',
      name: 'Sổ Tắm Đóng Dấu Chân: Mua 10 Tặng 2 Buổi Tắm Thảo Dược',
      serviceId: bathService.id,
      paidSessions: 10,
      bonusSessions: 2,
      totalSessions: 12,
      priceVnd: 1800000,
      validityDays: 365,
      description: 'Tiết kiệm ngay 2 buổi tắm miễn phí, dùng chung mọi chi nhánh và không lo rách/mất thẻ giấy!',
    },
  });

  // 7. TRẮC NGHIỆM 30 GIÂY "ĐỌC VỊ TRIỆU CHỨNG LÚC NỬA ĐÊM"
  await prisma.symptomTriageFlow.upsert({
    where: { code: 'TRIAGE-VOMIT-APPETITE' },
    update: {},
    create: {
      code: 'TRIAGE-VOMIT-APPETITE',
      symptomCategory: 'Tiêu hóa & Bỏ ăn',
      title: 'Bé bị nôn hoặc bỏ ăn bất thường',
      iconEmoji: '🤢',
      questionsJson: [
        {
          id: 'q1',
          question: 'Trong 12 giờ qua bé nôn bao nhiêu lần và có lẫn máu/vật lạ không?',
          options: [
            { label: 'Chỉ nôn 1 lần ra búi lông hoặc chút bọt vàng lúc đói, vẫn chạy nhảy', score: 1 },
            { label: 'Nôn 2–3 lần thức ăn chưa tiêu, bé hơi mệt', score: 3 },
            { label: 'Nôn liên tục, nôn ra máu/màu nâu sẫm hoặc nghi nuốt dị vật/bả', score: 10 },
          ],
        },
        {
          id: 'q2',
          question: 'Bé còn uống nước được và bụng có căng cứng không?',
          options: [
            { label: 'Vẫn uống nước bình thường, bụng mềm', score: 0 },
            { label: 'Uống ít nước, nằm ủ rũ một góc', score: 3 },
            { label: 'Bụng chướng căng đau hoặc lả người, nướu nhợt nhạt', score: 10 },
          ],
        },
      ],
      greenAdvice:
        'ĐÈN XANH: Có thể bé bị kích ứng dạ dày nhẹ do đói hoặc nôn búi lông. Tạm ngưng đồ ăn 4–6h (vẫn để nước sạch) rồi chia bữa nhỏ dễ tiêu.',
      yellowAdvice:
        'ĐÈN VÀNG: Bé có dấu hiệu viêm dạ dày ruột cần bác sĩ kiểm tra trong 12–24h tới để tránh mất nước. Hãy đặt lịch khám sáng mai ngay nhé!',
      redEmergencyAdvice:
        'ĐÈN ĐỎ KHẨN CẤP: Nguy cơ tắc ruột, ngộ độc hoặc xuất huyết tiêu hóa! Hãy bấm nút Báo Động Cấp Cứu SOS và đưa bé tới phòng khám ngay lập tức!',
    },
  });

  await prisma.symptomTriageFlow.upsert({
    where: { code: 'TRIAGE-SKIN-EAR' },
    update: {},
    create: {
      code: 'TRIAGE-SKIN-EAR',
      symptomCategory: 'Da liễu & Tai mắt',
      title: 'Bé gãi tai liên tục, rụng lông hoặc mẩn đỏ da',
      iconEmoji: '🐾',
      questionsJson: [
        {
          id: 'q1',
          question: 'Vùng da hoặc tai của bé có biểu hiện nào dưới đây?',
          options: [
            { label: 'Chỉ hơi khô lông nhẹ, không có mùi hôi hay mảng đỏ', score: 1 },
            { label: 'Tai có ráy nâu đen mùi hôi hoặc da rụng lông hình đồng xu', score: 4 },
            { label: 'Sưng phù mặt/mõm đột ngột kèm thở khò khè (sốc phản vệ)', score: 10 },
          ],
        },
      ],
      greenAdvice: 'ĐÈN XANH: Da lông bé chỉ hơi khô, bạn có thể đặt lịch Tắm thảo dược dưỡng ẩm cho bé.',
      yellowAdvice:
        'ĐÈN VÀNG: Nghi ngờ viêm tai rận/nấm da. Tránh tự bôi thuốc người, hãy đặt lịch soi da/tai với Bác sĩ thú y nhé!',
      redEmergencyAdvice:
        'ĐÈN ĐỎ KHẨN CẤP: Dấu hiệu dị ứng cấp tính/phù mạch! Bấm nút SOS đưa bé tới tiêm chống sốc ngay!',
    },
  });

  // 8. DANH MỤC & 20 SẢN PHẨM PET SHOP (CÓ ĐỐI CHIẾU DỊ ỨNG & SMART PANTRY)
  const catDryFood = await prisma.productCategory.upsert({
    where: { slug: 'hat-kho-dinh-duong' },
    update: {},
    create: { slug: 'hat-kho-dinh-duong', name: 'Hạt Khô Dinh Dưỡng', type: ProductCategoryType.DRY_FOOD, iconEmoji: '🥣', sortOrder: 1 },
  });
  const catWetFood = await prisma.productCategory.upsert({
    where: { slug: 'pate-sup-thuong' },
    update: {},
    create: { slug: 'pate-sup-thuong', name: 'Pate & Súp Thưởng', type: ProductCategoryType.WET_FOOD_PATE, iconEmoji: '🥫', sortOrder: 2 },
  });
  const catVetDiet = await prisma.productCategory.upsert({
    where: { slug: 'thuc-an-y-te-ke-don' },
    update: {},
    create: { slug: 'thuc-an-y-te-ke-don', name: 'Thức Ăn Y Tế Bác Sĩ Khuyên Dùng', type: ProductCategoryType.VET_PRESCRIPTION_DIET, iconEmoji: '💚', sortOrder: 3 },
  });
  const catLitter = await prisma.productCategory.upsert({
    where: { slug: 'cat-ve-sinh-huu-co' },
    update: {},
    create: { slug: 'cat-ve-sinh-huu-co', name: 'Cát Vệ Sinh Hữu Cơ', type: ProductCategoryType.CAT_LITTER, iconEmoji: '🌱', sortOrder: 4 },
  });
  const catToys = await prisma.productCategory.upsert({
    where: { slug: 'do-choi-phu-kien-xinh' },
    update: {},
    create: { slug: 'do-choi-phu-kien-xinh', name: 'Đồ Chơi & Phụ Kiện Xinh', type: ProductCategoryType.TOYS, iconEmoji: '🧸', sortOrder: 5 },
  });

  const sampleProducts = [
    {
      sku: 'FD-DOG-SALMON-2KG',
      slug: 'hat-ca-hoi-hypoallergenic-cho-poodle-2kg',
      categoryId: catDryFood.id,
      name: 'Hạt Cá Hồi Thủy Phân Mượt Lông Cho Poodle (Không Gà) 2kg',
      brand: 'Natural Core',
      priceVnd: 395000,
      targetSpecies: [PetSpecies.DOG],
      targetAgeGroup: PetAgeGroup.ADULT,
      ingredients: ['Cá hồi hữu cơ', 'Khoai lang', 'Dầu cá Omega-3', 'Hạt lanh'],
      isVetPrescription: false,
      packageWeightGrams: 2000,
      dailyGramPerKg: 22,
    },
    {
      sku: 'FD-DOG-CHICKEN-2KG',
      slug: 'hat-ga-nuong-rau-cu-cho-cun-2kg',
      categoryId: catDryFood.id,
      name: 'Hạt Gà Nướng & Rau Củ Giàu Đạm Cho Cún 2kg',
      brand: 'Royal Canin',
      priceVnd: 380000,
      targetSpecies: [PetSpecies.DOG],
      targetAgeGroup: PetAgeGroup.ADULT,
      // Sẽ tự động bật CẢNH BÁO ĐỎ DỊ ỨNG khi đang chọn hồ sơ bé Mochi!
      ingredients: ['Thịt gà', 'Gạo lứt', 'Mỡ gà', 'Cà rốt'],
      isVetPrescription: false,
      packageWeightGrams: 2000,
      dailyGramPerKg: 24,
    },
    {
      sku: 'FD-DOG-PUPPY-LAMB-15KG',
      slug: 'hat-cuu-sua-de-cho-cun-con-1-5kg',
      categoryId: catDryFood.id,
      name: 'Hạt Thịt Cừu & Sữa Dê Tăng Đề Kháng Cho Cún Con 1.5kg',
      brand: 'Zenith',
      priceVnd: 295000,
      targetSpecies: [PetSpecies.DOG],
      targetAgeGroup: PetAgeGroup.PUPPY_KITTEN,
      ingredients: ['Thịt cừu tươi', 'Sữa dê', 'Yến mạch', 'Việt quất'],
      isVetPrescription: false,
      packageWeightGrams: 1500,
      dailyGramPerKg: 28,
    },
    {
      sku: 'FD-CAT-INDOOR-2KG',
      slug: 'hat-meo-anh-long-ngan-indoor-2kg',
      categoryId: catDryFood.id,
      name: 'Hạt Mèo Trong Nhà Giảm Mùi Phân & Tiêu Búi Lông 2kg',
      brand: 'Royal Canin',
      priceVnd: 445000,
      targetSpecies: [PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ADULT,
      ingredients: ['Cá biển', 'Chất xơ tiêu búi lông', 'Lúa mạch', 'Taurine'],
      isVetPrescription: false,
      packageWeightGrams: 2000,
      dailyGramPerKg: 14,
    },
    {
      sku: 'FD-CAT-SALMON-15KG',
      slug: 'hat-ca-hoi-khong-ngu-coc-cho-meo-1-5kg',
      categoryId: catDryFood.id,
      name: 'Hạt Cá Hồi Không Ngũ Cốc (Grain-Free) Bóng Lông Mèo 1.5kg',
      brand: 'Nutrience',
      priceVnd: 420000,
      targetSpecies: [PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Cá hồi tươi', 'Cá trích', 'Đậu Hà Lan', 'Nam việt quất'],
      isVetPrescription: false,
      packageWeightGrams: 1500,
      dailyGramPerKg: 13,
    },
    {
      sku: 'VET-DOG-DERMA-15KG',
      slug: 'hat-y-te-viem-da-di-ung-hypoallergenic-1-5kg',
      categoryId: catVetDiet.id,
      name: 'Hạt Y Tế Thủy Phân Hỗ Trợ Viêm Da & Dị Ứng Thức Ăn 1.5kg',
      brand: 'Royal Canin Vet Diet',
      priceVnd: 520000,
      targetSpecies: [PetSpecies.DOG],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Đạm đậu nành thủy phân', 'Tinh bột tinh chế', 'EPA & DHA'],
      isVetPrescription: true,
      packageWeightGrams: 1500,
      dailyGramPerKg: 21,
    },
    {
      sku: 'VET-CAT-URINARY-15KG',
      slug: 'hat-y-te-tiet-nieu-soi-than-meo-1-5kg',
      categoryId: catVetDiet.id,
      name: 'Hạt Y Tế Hỗ Trợ Tiết Niệu & Ngừa Sỏi Bàng Quang Mèo 1.5kg',
      brand: 'Royal Canin Urinary S/O',
      priceVnd: 510000,
      targetSpecies: [PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ADULT,
      ingredients: ['Đạm thủy phân', 'Khoáng cân bằng pH', 'Omega-3', 'Taurine'],
      isVetPrescription: true,
      packageWeightGrams: 1500,
      dailyGramPerKg: 13,
    },
    {
      sku: 'VET-RECOVERY-CAN',
      slug: 'pate-y-te-phuc-hoi-sau-om-195g',
      categoryId: catVetDiet.id,
      name: 'Pate Y Tế Siêu Dinh Dưỡng Phục Hồi Sau Bệnh / Phẫu Thuật 195g',
      brand: 'Royal Canin Recovery',
      priceVnd: 85000,
      targetSpecies: [PetSpecies.DOG, PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Đạm tinh khiết dễ hấp thu', 'Vitamin nhóm B', 'Kẽm', 'Arginine'],
      isVetPrescription: true,
      packageWeightGrams: 195,
      dailyGramPerKg: null,
    },
    {
      sku: 'WT-CAT-CIAO-TUNA-4PK',
      slug: 'sup-thuong-ciao-ca-ngu-so-diep-4-thanh',
      categoryId: catWetFood.id,
      name: 'Súp Thưởng CIAO Cá Ngừ & Sò Điệp Nhật Bản (Gói 4 thanh)',
      brand: 'Inaba CIAO',
      priceVnd: 38000,
      targetSpecies: [PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Cá ngừ đại dương', 'Chiết xuất sò điệp', 'Trà xanh khử mùi'],
      isVetPrescription: false,
      packageWeightGrams: 56,
      dailyGramPerKg: null,
    },
    {
      sku: 'WT-CAT-PATE-SALMON',
      slug: 'pate-tuoi-ca-hoi-bi-do-cho-meo-85g',
      categoryId: catWetFood.id,
      name: 'Pate Tươi Cá Hồi & Bí Đỏ Mềm Mượt Lon 85g',
      brand: 'Nekko Gold',
      priceVnd: 26000,
      targetSpecies: [PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Cá hồi', 'Bí đỏ', 'Nước dùng cá', 'Vitamin E'],
      isVetPrescription: false,
      packageWeightGrams: 85,
      dailyGramPerKg: null,
    },
    {
      sku: 'WT-DOG-PATE-BEEF',
      slug: 'pate-bo-ham-ca-rot-cho-cun-130g',
      categoryId: catWetFood.id,
      name: 'Pate Bò Hầm Rau Củ Không Chất Bảo Quản 130g',
      brand: 'Monge',
      priceVnd: 35000,
      targetSpecies: [PetSpecies.DOG],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Thịt bò tươi', 'Cà rốt', 'Đậu xanh'],
      isVetPrescription: false,
      packageWeightGrams: 130,
      dailyGramPerKg: null,
    },
    {
      sku: 'WT-DOG-DENTAL-BONE',
      slug: 'xuong-gam-sach-rang-thom-mieng-bac-ha',
      categoryId: catWetFood.id,
      name: 'Túi Xương Gặm Sạch Cao Răng Hương Sữa & Bạc Hà 180g',
      brand: 'Orgo',
      priceVnd: 65000,
      targetSpecies: [PetSpecies.DOG],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Tinh bột khoai', 'Sữa tách béo', 'Chiết xuất bạc hà', 'Canxi'],
      isVetPrescription: false,
      packageWeightGrams: 180,
      dailyGramPerKg: null,
    },
    {
      sku: 'LT-TOFU-PEACH-6L',
      slug: 'cat-dau-nanh-huong-dao-sua-6l',
      categoryId: catLitter.id,
      name: 'Cát Đậu Nành Hữu Cơ Hương Đào Sữa Xả Được Toilet 6L (2.5kg)',
      brand: 'Cature Tofu',
      priceVnd: 135000,
      targetSpecies: [PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Bã đậu nành tự nhiên', 'Tinh bột ngô', 'Hương đào thực phẩm'],
      isVetPrescription: false,
      packageWeightGrams: 2500,
      dailyGramPerKg: 25,
    },
    {
      sku: 'LT-TOFU-GREEN-TEA-6L',
      slug: 'cat-dau-nanh-tra-xanh-khu-mui-6l',
      categoryId: catLitter.id,
      name: 'Cát Đậu Nành Trà Xanh Khử Khuẩn Không Bụi 6L (2.5kg)',
      brand: 'KitCat SoyaClump',
      priceVnd: 145000,
      targetSpecies: [PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Đậu nành hữu cơ', 'Tinh chất trà xanh'],
      isVetPrescription: false,
      packageWeightGrams: 2500,
      dailyGramPerKg: 25,
    },
    {
      sku: 'TY-DUCK-SQUEAK',
      slug: 'vit-cao-su-vang-chit-chit-dang-yeu',
      categoryId: catToys.id,
      name: 'Đồ Chơi Vịt Vàng Chít Chít Cao Su Tự Nhiên An Toàn',
      brand: 'Pawfect Boutique',
      priceVnd: 55000,
      targetSpecies: [PetSpecies.DOG, PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Cao su thiên nhiên không BPA'],
      isVetPrescription: false,
      packageWeightGrams: null,
      dailyGramPerKg: null,
    },
    {
      sku: 'TY-PLUSH-CROISSANT',
      slug: 'thu-bong-banh-sung-bo-tieng-soat-soat',
      categoryId: catToys.id,
      name: 'Thú Bông Bánh Sừng Bò Croissant Giấu Hạt Giải Tỏa Stress',
      brand: 'Pethroom Style',
      priceVnd: 115000,
      targetSpecies: [PetSpecies.DOG, PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Vải bông Velvet mềm', 'Giấy sột soạt bên trong'],
      isVetPrescription: false,
      packageWeightGrams: null,
      dailyGramPerKg: null,
    },
    {
      sku: 'TY-CAT-FEATHER-WAND',
      slug: 'can-cau-meo-chuong-long-vu-pastel',
      categoryId: catToys.id,
      name: 'Cần Câu Mèo Lông Vũ Pastel Đính Chuông Nhỏ',
      brand: 'Pawfect Boutique',
      priceVnd: 49000,
      targetSpecies: [PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Gỗ sồi nhẹ', 'Lông vũ tự nhiên', 'Chuông đồng'],
      isVetPrescription: false,
      packageWeightGrams: null,
      dailyGramPerKg: null,
    },
    {
      sku: 'TY-CATNIP-FISH',
      slug: 'ca-bong-nhoi-co-meo-catnip-huu-co',
      categoryId: catToys.id,
      name: 'Cá Bông Mũm Mĩm Nhồi Cỏ Mèo Catnip Hữu Cơ',
      brand: 'Pawfect Boutique',
      priceVnd: 69000,
      targetSpecies: [PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Vải cotton', 'Cỏ mèo Catnip sấy khô 100%'],
      isVetPrescription: false,
      packageWeightGrams: null,
      dailyGramPerKg: null,
    },
    {
      sku: 'TY-ROPE-BONE-PASTEL',
      slug: 'day-thung-tet-khuc-xuong-pastel-sach-rang',
      categoryId: catToys.id,
      name: 'Dây Thừng Tết Khúc Xương Pastel Gặm Sạch Kẽ Răng',
      brand: 'Pawfect Boutique',
      priceVnd: 62000,
      targetSpecies: [PetSpecies.DOG],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Sợi cotton tự nhiên nhuộm màu thực vật'],
      isVetPrescription: false,
      packageWeightGrams: null,
      dailyGramPerKg: null,
    },
    {
      sku: 'TY-PEACH-COLLAR-BELL',
      slug: 'vong-co-no-hong-dao-kem-moc-the-qr',
      categoryId: catToys.id,
      name: 'Vòng Cổ Nơ Hồng Đào Pastel (Có Khoen Đeo Thẻ QR Chống Lạc)',
      brand: 'Pawfect Boutique',
      priceVnd: 89000,
      targetSpecies: [PetSpecies.DOG, PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients: ['Vải lụa mềm chống hằn lông', 'Khóa chống nghẹn tự bung'],
      isVetPrescription: false,
      packageWeightGrams: null,
      dailyGramPerKg: null,
    },
  ];

  let firstDogFoodId: string | null = null;
  for (const item of sampleProducts) {
    const prod = await prisma.product.upsert({
      where: { sku: item.sku },
      update: {},
      create: item,
    });
    if (item.sku === 'FD-DOG-SALMON-2KG') {
      firstDogFoodId = prod.id;
    }

    // Khởi tạo tồn kho tại cả 2 chi nhánh
    for (const branch of [branchQ1, branchThaoDien]) {
      await prisma.branchInventory.upsert({
        where: { branchId_productId: { branchId: branch.id, productId: prod.id } },
        update: {},
        create: {
          branchId: branch.id,
          productId: prod.id,
          quantity: 25,
          lowStockThreshold: 5,
        },
      });
    }
  }

  // Khởi tạo mẫu 1 bản ghi Smart Pantry đang sắp chạm ngưỡng nhắc mua hạt cho bé Mochi
  if (firstDogFoodId) {
    const existingPantry = await prisma.smartPantryTracker.count({ where: { petId: petMochi.id } });
    if (existingPantry === 0) {
      const purchasedAt = new Date();
      purchasedAt.setDate(purchasedAt.getDate() - 20);
      const runOut = new Date();
      runOut.setDate(runOut.getDate() + 4); // Còn đúng 4 ngày nữa là chạm đáy bát!

      await prisma.smartPantryTracker.create({
        data: {
          petId: petMochi.id,
          productId: firstDogFoodId,
          packageWeightGrams: 2000,
          dailyConsumptionGrams: 84,
          purchasedAt,
          estimatedRunOutDate: runOut,
        },
      });
    }
  }

  await prisma.systemMeta.upsert({
    where: { key: 'seed_version' },
    update: { value: 'v0.1.0' },
    create: { key: 'seed_version', value: 'v0.1.0' },
  });

  console.log(`✅ Hoàn tất nạp dữ liệu mẫu Pawfect Care v0.1.0 (Admin: ${adminUser.phone})!`);
}

main()
  .catch((error) => {
    console.error('❌ Lỗi khi chạy seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
