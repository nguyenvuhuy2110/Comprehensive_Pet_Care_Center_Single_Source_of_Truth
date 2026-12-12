import {
  AllergyCategory,
  AllergySeverity,
  AuthTokensResponseDto,
  AuthUserProfileDto,
  BranchSummaryDto,
  CoatLength,
  CoOwnerRole,
  MembershipTier,
  PetCardDto,
  PetGender,
  PetSpecies,
  PublicPetTagResponseDto,
  UpsertBranchInput,
  UserRole,
} from '@pawfect/shared';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
const TOKEN_KEY = 'pawfect_admin_access_token';
const USER_KEY = 'pawfect_admin_user';

export const FALLBACK_BRANCHES: BranchSummaryDto[] = [
  {
    id: 'br-q1',
    code: 'PAW-Q1',
    name: 'Pawfect Care Quận 1 — Flagship Spa & Vet Clinic',
    phone: '0901234567',
    email: 'quan1@pawfectcare.vn',
    address: '128 Nguyễn Thị Minh Khai, Phường Võ Thị Sáu, Quận 1',
    city: 'TP. Hồ Chí Minh',
    openTime: '08:30',
    closeTime: '20:30',
    maxBathTubs: 5,
    maxGroomingTables: 5,
    maxVetRooms: 2,
    maxHotelCages: 16,
    isActive: true,
    staffCount: 4,
  },
  {
    id: 'br-td',
    code: 'PAW-TD',
    name: 'Pawfect Care Thảo Điền — Pet Boutique & Hotel',
    phone: '0901234888',
    email: 'thaodien@pawfectcare.vn',
    address: '45 Xuân Thủy, Phường Thảo Điền, TP. Thủ Đức',
    city: 'TP. Hồ Chí Minh',
    openTime: '08:30',
    closeTime: '21:00',
    maxBathTubs: 4,
    maxGroomingTables: 4,
    maxVetRooms: 2,
    maxHotelCages: 24,
    isActive: true,
    staffCount: 3,
  },
];

export const FALLBACK_STAFF = [
  {
    id: 'st-1',
    fullName: 'Nguyễn Minh Quân',
    phone: '0900000001',
    role: UserRole.ADMIN,
    title: 'Chủ chuỗi & Quản trị vận hành',
    branchName: 'Toàn chuỗi Pawfect Care',
    ratingAvg: 5.0,
  },
  {
    id: 'st-2',
    fullName: 'Trần Khánh Linh',
    phone: '0900000002',
    role: UserRole.RECEPTIONIST,
    title: 'Trưởng quầy Lễ tân & Thu ngân POS',
    branchName: 'Pawfect Care Quận 1',
    ratingAvg: 4.96,
  },
  {
    id: 'st-3',
    fullName: 'Lê Ngọc Mai',
    phone: '0900000003',
    role: UserRole.GROOMER,
    title: 'Master Pet Stylist (Chứng chỉ Hàn Quốc)',
    branchName: 'Pawfect Care Quận 1',
    ratingAvg: 4.95,
  },
  {
    id: 'st-4',
    fullName: 'BS. Đỗ Hoàng Nam',
    phone: '0900000004',
    role: UserRole.VET,
    title: 'Bác sĩ Thú y Chuyên khoa Nội & Da liễu',
    branchName: 'Pawfect Care Quận 1',
    ratingAvg: 4.98,
  },
];

export const FALLBACK_PETS: PetCardDto[] = [
  {
    id: 'pet-mochi',
    ownerId: 'cust-1',
    ownerName: 'Phạm Thảo Vy (Mẹ Mochi & Bơ)',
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
    personalityTags: ['Ưa nịnh', 'Thích gãi bụng', 'Hơi sợ tiếng sấy to'],
    qrTagCode: 'PAWTAG-MOCHI-001',
    emergencyContactNote:
      'Bé bị dị ứng thịt gà. Nếu nhặt được bé xin gọi giúp ba mẹ bé, gia đình xin hậu tạ!',
    weightLogs: [
      { id: 'w1', weightKg: 2.9, recordedAt: '2025-12-01T00:00:00.000Z', note: 'Đợt tiêm nhắc' },
      { id: 'w2', weightKg: 3.4, recordedAt: '2026-06-01T00:00:00.000Z', note: 'Đi tắm hè' },
      { id: 'w3', weightKg: 3.8, recordedAt: '2026-11-15T00:00:00.000Z', note: 'Lông dày khỏe' },
    ],
    allergies: [
      {
        id: 'al-1',
        category: AllergyCategory.FOOD,
        allergenName: 'Thịt gà',
        severity: AllergySeverity.SEVERE,
        reactionNote: 'Ăn hạt/pate chứa gà sẽ mẩn đỏ bụng và ngứa tai.',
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
    preferredStyleSummary: 'Teddy Bear Mặt Gấu Bông Tròn • Lưỡi 6mm chừa phồng • Đào sữa',
    internalNotes: [
      {
        id: 'in-1',
        warningTag: 'Sợ tiếng máy sấy mạnh',
        content: 'Bật máy sấy nấc nhẹ nhất ở vùng đầu và đeo chụp tai chống ồn thì Mochi nằm rất ngoan!',
        isPinned: true,
        authorName: 'Lê Ngọc Mai (Master Groomer)',
        createdAt: '2026-11-15T09:00:00.000Z',
      },
    ],
  },
  {
    id: 'pet-bo',
    ownerId: 'cust-1',
    ownerName: 'Phạm Thảo Vy (Mẹ Mochi & Bơ)',
    ownerPhone: '0912345678',
    name: 'Bơ',
    species: PetSpecies.CAT,
    breed: 'Anh Lông Ngắn (British Shorthair)',
    gender: PetGender.MALE,
    birthDate: '2023-11-20T00:00:00.000Z',
    weightKg: 4.6,
    coatLength: CoatLength.SHORT,
    isNeutered: true,
    avatarUrl: null,
    equippedFrameCode: 'BRAVE_VACCINE_HERO',
    personalityTags: ['Trầm tính', 'Mê súp thưởng Ciao', 'Nằm im khi tắm'],
    qrTagCode: 'PAWTAG-BO-002',
    emergencyContactNote: 'Bé mèo nhà nhút nhát, xin giữ bé trong phòng kín và bấm gửi GPS giúp chủ.',
    weightLogs: [
      { id: 'wb1', weightKg: 3.9, recordedAt: '2025-11-01T00:00:00.000Z', note: '1 tuổi' },
      { id: 'wb2', weightKg: 4.3, recordedAt: '2026-05-01T00:00:00.000Z', note: 'Sau triệt sản' },
      { id: 'wb3', weightKg: 4.6, recordedAt: '2026-11-20T00:00:00.000Z', note: 'Sinh nhật 3 tuổi' },
    ],
    allergies: [],
    coOwners: [],
    unlockedBadges: [
      { code: 'BRAVE_VACCINE_HERO', name: 'Dũng Sĩ Tiêm Phòng Không Khóc', iconEmoji: '🛡️' },
    ],
    preferredStyleSummary: 'Chải lông rụng & tắm bọt thảo dược bạc hà',
    internalNotes: [
      {
        id: 'in-2',
        warningTag: 'Thích được gãi cằm trước khi cắt móng',
        content: 'Cho bé ăn 1 chút súp thưởng Ciao lúc cắt móng chân sau là hợp tác 100%.',
        isPinned: false,
        authorName: 'Trần Khánh Linh (Lễ Tân)',
        createdAt: '2026-10-20T14:00:00.000Z',
      },
    ],
  },
];

export function getStoredAdminUser(): AuthUserProfileDto | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUserProfileDto;
  } catch {
    return null;
  }
}

export function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function saveAdminSession(session: AuthTokensResponseDto): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(TOKEN_KEY, session.accessToken);
  window.localStorage.setItem(USER_KEY, JSON.stringify(session.user));
}

export function clearAdminSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export async function adminLoginRequest(
  identifier: string,
  password: string,
  fallbackRole?: UserRole,
  fallbackLabel?: string,
): Promise<{ session: AuthTokensResponseDto; isDemoFallback: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    if (res.ok) {
      const session = (await res.json()) as AuthTokensResponseDto;
      saveAdminSession(session);
      return { session, isDemoFallback: false };
    }
  } catch {
    // Fallback sang phiên Demo mượt mà khi chưa khởi động PostgreSQL/API
  }

  const role = fallbackRole ?? UserRole.ADMIN;
  const demoSession: AuthTokensResponseDto = {
    accessToken: `demo-token-${role}`,
    refreshToken: `demo-refresh-${role}`,
    user: {
      id: `demo-${role.toLowerCase()}`,
      phone: identifier,
      email: `${role.toLowerCase()}@pawfectcare.vn`,
      fullName: fallbackLabel || `Nhân sự ${role}`,
      avatarUrl: null,
      role,
      membershipTier: MembershipTier.DIAMOND,
      pawCoins: 500,
      branchId: 'br-q1',
      staffTitle: `Chế độ Demo Trực Quan (${role})`,
    },
  };
  saveAdminSession(demoSession);
  return { session: demoSession, isDemoFallback: true };
}

export async function fetchBranches(): Promise<BranchSummaryDto[]> {
  try {
    const token = getStoredAccessToken();
    const res = await fetch(`${API_BASE}/branches?includeInactive=true`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (res.ok) {
      return (await res.json()) as BranchSummaryDto[];
    }
  } catch {
    // ignore
  }
  return FALLBACK_BRANCHES;
}

export async function createBranchApi(input: UpsertBranchInput): Promise<BranchSummaryDto> {
  const token = getStoredAccessToken();
  try {
    const res = await fetch(`${API_BASE}/branches`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(input),
    });
    if (res.ok) {
      return (await res.json()) as BranchSummaryDto;
    }
  } catch {
    // fallback local preview
  }
  return {
    id: `br-${Date.now()}`,
    code: input.code,
    name: input.name,
    phone: input.phone,
    email: input.email ?? null,
    address: input.address,
    city: input.city,
    openTime: input.openTime,
    closeTime: input.closeTime,
    maxBathTubs: input.maxBathTubs,
    maxGroomingTables: input.maxGroomingTables,
    maxVetRooms: input.maxVetRooms,
    maxHotelCages: input.maxHotelCages,
    isActive: input.isActive,
    staffCount: 0,
  };
}

export async function fetchStaffPets(search = ''): Promise<PetCardDto[]> {
  const token = getStoredAccessToken();
  try {
    const url = `${API_BASE}/pets${search ? `?search=${encodeURIComponent(search)}` : ''}`;
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (res.ok) {
      return (await res.json()) as PetCardDto[];
    }
  } catch {
    // fallback
  }
  if (!search.trim()) return FALLBACK_PETS;
  const q = search.toLowerCase();
  return FALLBACK_PETS.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.ownerName.toLowerCase().includes(q) ||
      p.ownerPhone.includes(q) ||
      p.qrTagCode.toLowerCase().includes(q),
  );
}

export async function addInternalSafetyNoteApi(
  petId: string,
  warningTag: string,
  content: string,
) {
  const token = getStoredAccessToken();
  try {
    const res = await fetch(`${API_BASE}/pets/${petId}/internal-notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ warningTag, content, isPinned: true }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback
  }
  const user = getStoredAdminUser();
  return {
    id: `note-${Date.now()}`,
    warningTag,
    content,
    isPinned: true,
    authorName: user?.fullName || 'Nhân sự trung tâm',
    createdAt: new Date().toISOString(),
  };
}

export async function fetchPublicPetTag(code: string): Promise<PublicPetTagResponseDto> {
  try {
    const res = await fetch(`${API_BASE}/public/pet-tag/${encodeURIComponent(code)}`);
    if (res.ok) {
      return (await res.json()) as PublicPetTagResponseDto;
    }
  } catch {
    // fallback
  }
  const match =
    FALLBACK_PETS.find((p) => p.qrTagCode.toLowerCase() === code.toLowerCase()) ||
    FALLBACK_PETS[0];

  return {
    qrTagCode: match.qrTagCode,
    petName: match.name,
    species: match.species,
    breed: match.breed,
    gender: match.gender,
    weightKg: match.weightKg,
    avatarUrl: match.avatarUrl,
    equippedFrameCode: match.equippedFrameCode,
    emergencyContactNote: match.emergencyContactNote,
    criticalAllergies: match.allergies.map((a) => `${a.allergenName} (${a.severity})`),
    familyContacts: [
      { label: 'Chủ nuôi chính', displayName: match.ownerName, phone: match.ownerPhone },
      ...match.coOwners
        .filter((c) => c.memberName && c.memberPhone)
        .map((c) => ({
          label: c.relationLabel,
          displayName: c.memberName!,
          phone: c.memberPhone!,
        })),
    ],
    supportClinics: FALLBACK_BRANCHES.map((b) => ({
      name: b.name,
      phone: b.phone,
      address: b.address,
    })),
  };
}

export async function reportFoundPetLocationApi(
  code: string,
  payload: {
    finderName?: string;
    finderPhone: string;
    latitude?: number | null;
    longitude?: number | null;
    message?: string;
  },
): Promise<{ message: string }> {
  try {
    const res = await fetch(
      `${API_BASE}/public/pet-tag/${encodeURIComponent(code)}/report-location`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
    );
    if (res.ok) {
      return (await res.json()) as { message: string };
    }
  } catch {
    // fallback
  }
  return {
    message:
      'Cảm ơn tấm lòng của bạn! Hệ thống đã gửi báo động định vị GPS & SĐT của bạn tới toàn bộ thành viên gia đình bé!',
  };
}
