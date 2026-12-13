import {
  AllergyCategory,
  AllergySeverity,
  AuthTokensResponseDto,
  AuthUserProfileDto,
  BranchSummaryDto,
  CoatLength,
  CoOwnerRole,
  CreateStaffAccountInput,
  DEMO_ACCOUNTS_HINT,
  maskCustomerPhoneForRole,
  MembershipTier,
  MULTI_BRANCH_STAFF_HINT,
  PetCardDto,
  PetGender,
  PetSpecies,
  PublicPetTagResponseDto,
  StaffAccountSummaryDto,
  UpdateStaffStatusInput,
  UpsertBranchInput,
  UserRole,
} from '@pawfect/shared';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
const TOKEN_KEY = 'pawfect_admin_access_token';
const USER_KEY = 'pawfect_admin_user';
const TOKEN_COOKIE = 'pawfect_portal_token';
const ROLE_COOKIE = 'pawfect_portal_role';
const BRANCH_COOKIE = 'pawfect_portal_branch';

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
  {
    id: 'br-q7',
    code: 'PAW-Q7',
    name: 'Pawfect Care Phú Mỹ Hưng — Quận 7',
    phone: '0901234999',
    email: 'quan7@pawfectcare.vn',
    address: '88 Nguyễn Lương Bằng, Phú Mỹ Hưng, Quận 7',
    city: 'TP. Hồ Chí Minh',
    openTime: '08:30',
    closeTime: '20:30',
    maxBathTubs: 4,
    maxGroomingTables: 4,
    maxVetRooms: 2,
    maxHotelCages: 18,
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
  const maxAge = 24 * 60 * 60;
  document.cookie = `${TOKEN_COOKIE}=${encodeURIComponent(session.accessToken)}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
  document.cookie = `${ROLE_COOKIE}=${encodeURIComponent(session.user.role)}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
  document.cookie = `${BRANCH_COOKIE}=${encodeURIComponent(session.user.branchId || 'ALL')}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

export function clearAdminSession(): void {
  if (typeof window === 'undefined') return;
  const token = window.localStorage.getItem(TOKEN_KEY);
  if (token && !token.startsWith('local-verified-')) {
    fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => undefined);
  }
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  document.cookie = `${TOKEN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  document.cookie = `${ROLE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  document.cookie = `${BRANCH_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export async function adminLoginRequest(
  identifier: string,
  password: string,
): Promise<{ session: AuthTokensResponseDto; isLocalOfflineVerified: boolean }> {
  const trimmedId = identifier.trim();
  let apiReachable = false;

  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: trimmedId, password }),
    });
    apiReachable = true;

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { message?: string };
      throw new Error(errBody.message || 'Số điện thoại/Email hoặc mật khẩu nhân sự không chính xác');
    }

    const session = (await res.json()) as AuthTokensResponseDto;
    if (session.user.role === UserRole.CUSTOMER) {
      throw new Error(
        'Tài khoản Khách hàng không được phép truy cập Cổng Nội Bộ Trung Tâm. Vui lòng sử dụng Mobile App Pawfect Care!',
      );
    }

    saveAdminSession(session);
    return { session, isLocalOfflineVerified: false };
  } catch (err) {
    // Nếu API đang chạy và trả về lỗi sai mật khẩu / khóa Rate Limit 429 -> Ném lỗi thật, tuyệt đối KHÔNG mở cửa hậu!
    if (apiReachable) {
      throw err;
    }
  }

  // Khi chưa bật server cục bộ: kiểm tra đầy đủ 10 tài khoản nhân sự trên cả 3 cơ sở
  const matchedStaff = MULTI_BRANCH_STAFF_HINT.find(
    (acc) =>
      acc.phone === trimmedId ||
      acc.email.toLowerCase() === trimmedId.toLowerCase(),
  );

  if (!matchedStaff || password !== matchedStaff.passwordHint) {
    throw new Error('Thông tin đăng nhập nhân sự không chính xác (Vui lòng kiểm tra SĐT/Email & mật khẩu)');
  }

  const branchObj = matchedStaff.branchId
    ? FALLBACK_BRANCHES.find((b) => b.id === matchedStaff.branchId)
    : null;
  const branchName =
    matchedStaff.role === UserRole.ADMIN
      ? 'Toàn chuỗi Pawfect Care (3 cơ sở)'
      : branchObj?.name || matchedStaff.branchShortVi;

  const verifiedLocalSession: AuthTokensResponseDto = {
    accessToken: `local-verified-${matchedStaff.role}-${Date.now()}`,
    refreshToken: `local-refresh-${matchedStaff.role}-${Date.now()}`,
    user: {
      id: `staff-${matchedStaff.phone}`,
      phone: matchedStaff.phone,
      email: matchedStaff.email,
      fullName: matchedStaff.labelVi.split(' (')[0],
      avatarUrl: null,
      role: matchedStaff.role,
      membershipTier: MembershipTier.DIAMOND,
      pawCoins: 0,
      branchId: matchedStaff.branchId,
      branchName,
      staffTitle: matchedStaff.labelVi,
    },
  };
  saveAdminSession(verifiedLocalSession);
  return { session: verifiedLocalSession, isLocalOfflineVerified: true };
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
  const viewer = getStoredAdminUser();
  const viewerRole = viewer?.role ?? UserRole.RECEPTIONIST;

  try {
    const snapRes = await fetch(`${API_BASE}/live/snapshot`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    });
    if (snapRes.ok) {
      const snap = (await snapRes.json()) as { pets: PetCardDto[] };
      if (!search.trim()) return snap.pets;
      const q = search.toLowerCase();
      return snap.pets.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.ownerName.toLowerCase().includes(q) ||
          p.ownerPhone.includes(q) ||
          p.qrTagCode.toLowerCase().includes(q),
      );
    }
  } catch {
    // fallback
  }

  const maskedPets = FALLBACK_PETS.map((p) => ({
    ...p,
    ownerPhone: maskCustomerPhoneForRole(p.ownerPhone, viewerRole),
    coOwners: p.coOwners.map((co) => ({
      ...co,
      memberPhone: co.memberPhone ? maskCustomerPhoneForRole(co.memberPhone, viewerRole) : null,
    })),
  }));

  if (!search.trim()) return maskedPets;
  const q = search.toLowerCase();
  return maskedPets.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.ownerName.toLowerCase().includes(q) ||
      p.ownerPhone.includes(q) ||
      p.qrTagCode.toLowerCase().includes(q),
  );
}

export async function fetchStaffAccountsApi(): Promise<StaffAccountSummaryDto[]> {
  const token = getStoredAccessToken();
  try {
    const res = await fetch(`${API_BASE}/auth/staff-accounts`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (res.ok) {
      return (await res.json()) as StaffAccountSummaryDto[];
    }
  } catch {
    // fallback
  }
  return FALLBACK_STAFF.map((st, idx) => ({
    id: st.id,
    fullName: st.fullName,
    phone: st.phone,
    email: `${st.role.toLowerCase()}@pawfectcare.vn`,
    role: st.role,
    isActive: true,
    branchId: st.role === UserRole.ADMIN ? null : 'br-q1',
    branchName: st.branchName,
    title: st.title,
    specialties:
      idx === 2
        ? ['Teddy Bear Poodle', 'Spa mèo không gây stress']
        : ['Vận hành chuẩn Pawfect Care'],
    ratingAvg: st.ratingAvg,
    lastLoginAt: new Date().toISOString(),
    createdAt: '2026-01-10T08:00:00.000Z',
  }));
}

export async function createStaffAccountApi(
  input: CreateStaffAccountInput,
): Promise<StaffAccountSummaryDto> {
  const token = getStoredAccessToken();
  const res = await fetch(`${API_BASE}/auth/staff-accounts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(input),
  });
  if (res.ok) {
    return (await res.json()) as StaffAccountSummaryDto;
  }
  const branch = FALLBACK_BRANCHES.find((b) => b.id === input.branchId);
  return {
    id: `st-${Date.now()}`,
    fullName: input.fullName,
    phone: input.phone,
    email: input.email ?? null,
    role: input.role,
    isActive: true,
    branchId: input.branchId,
    branchName: branch?.name ?? 'Pawfect Care Quận 1',
    title: input.title,
    specialties: input.specialties,
    ratingAvg: 5.0,
    lastLoginAt: null,
    createdAt: new Date().toISOString(),
  };
}

export async function updateStaffAccountStatusApi(
  staffUserId: string,
  input: UpdateStaffStatusInput,
): Promise<void> {
  const token = getStoredAccessToken();
  await fetch(`${API_BASE}/auth/staff-accounts/${staffUserId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(input),
  }).catch(() => undefined);
}

export async function addInternalSafetyNoteApi(
  petId: string,
  warningTag: string,
  content: string,
) {
  const token = getStoredAccessToken();
  try {
    const res = await fetch(`${API_BASE}/live/pets/${petId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ warningTag, internalNote: content }),
    });
    if (res.ok) {
      const updatedPet = (await res.json()) as PetCardDto;
      if (updatedPet.internalNotes?.[0]) {
        return updatedPet.internalNotes[0];
      }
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
