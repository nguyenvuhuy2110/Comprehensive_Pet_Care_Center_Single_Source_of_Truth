import React, { createContext, useContext, useState } from 'react';
import {
  AllergyCategory,
  AllergySeverity,
  AppointmentStatus,
  AuthTokensResponseDto,
  AuthUserProfileDto,
  BUSINESS_RULES,
  CoatLength,
  computeSpaQuoteForPet,
  CoOwnerRole,
  GroomingStyleDto,
  MembershipTier,
  PetCardDto,
  PetGender,
  PetSpecies,
  PreCheckFlag,
  ServiceCategory,
  SPA_STAGE_TIMELINE,
  SpaAppointmentCardDto,
  SpaServiceCatalogDto,
  SpaStage,
  UserRole,
} from '@pawfect/shared';

const API_BASE = 'http://localhost:4000/api';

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
  trackingSteps: [
    {
      stage: SpaStage.CHECKED_IN,
      note: 'Đã tiếp nhận & gửi biên bản 30s',
      beforeImageUrl: null,
      afterImageUrl: null,
      completedAt: new Date().toISOString(),
    },
    {
      stage: SpaStage.BATHING,
      note: 'Đang tắm bọt thảo dược yến mạch',
      beforeImageUrl: null,
      afterImageUrl: null,
      completedAt: new Date().toISOString(),
    },
  ],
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
  savedFormula: {
    preferredStyleName: 'Teddy Bear Mặt Gấu Bông Tròn',
    backBladeMm: 'Lưỡi 6mm chừa độ phồng',
    bellyBladeMm: 'Vệ sinh gọn 3mm',
    legsScissorNote: 'Cắt kéo ống chuông tròn',
    faceTailNote: 'Mặt Teddy tròn má phính',
    preferredScent: 'Đào sữa ngọt ngào (Peach Milk)',
    updatedByStaffName: 'Cô Lê Ngọc Mai',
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
}

const PawfectMobileContext = createContext<PawfectMobileContextValue | null>(null);

export function PawfectMobileProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserProfileDto | null>({
    id: 'cust-1',
    phone: '0912345678',
    email: 'me.mochi@gmail.com',
    fullName: 'Phạm Thảo Vy (Mẹ Mochi & Bơ)',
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

  const selectedPet = pets.find((p) => p.id === selectedPetId) || pets[0];

  const syncPetsFromApi = async (token: string) => {
    try {
      const res = await fetch(`${API_BASE}/pets`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const list = (await res.json()) as PetCardDto[];
        if (list.length > 0) {
          setPets(list);
          setSelectedPetId(list[0].id);
        }
      }
    } catch {
      // Offline demo fallback
    }
  };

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
        await syncPetsFromApi(data.accessToken);
        return;
      }
    } catch {
      // fallback
    }
    setUser({
      id: 'cust-1',
      phone: identifier,
      email: 'me.mochi@gmail.com',
      fullName: 'Phạm Thảo Vy (Mẹ Mochi & Bơ)',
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

    const dateStr = new Date().toISOString().slice(0, 10);
    const startIso = new Date(`${dateStr}T${params.slotTimeLabel}:00`).toISOString();

    if (accessToken) {
      try {
        const res = await fetch(`${API_BASE}/spa/appointments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            branchId: params.branchId,
            petId: selectedPet.id,
            serviceId: service.id,
            scheduledAt: startIso,
            groomingStyleId: params.groomingStyleId,
            useSavedFormula: params.useSavedFormula,
          }),
        });
        if (res.ok) {
          const created = (await res.json()) as SpaAppointmentCardDto;
          setActiveSpaAppointment(created);
          return;
        }
      } catch {
        // fallback
      }
    }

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
      preCheck: {
        id: `pc-${Date.now()}`,
        flags: [PreCheckFlag.NORMAL_HEALTHY],
        photoUrls: [],
        staffNote: `Đã đón bé ${selectedPet.name} lúc ${params.slotTimeLabel}. Da lông khỏe mạnh, mời Ba Mẹ bấm xác nhận nhé!`,
        referToVet: false,
        customerConfirmedAt: null,
        createdAt: new Date().toISOString(),
      },
    });
  };

  const confirmSpaPreCheckOneTap = async () => {
    if (accessToken) {
      try {
        await fetch(
          `${API_BASE}/spa/appointments/${activeSpaAppointment.id}/pre-check/confirm`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        );
      } catch {
        // fallback
      }
    }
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
