import React, { createContext, useContext, useState } from 'react';
import {
  AllergyCategory,
  AllergySeverity,
  AuthTokensResponseDto,
  AuthUserProfileDto,
  CoatLength,
  CoOwnerRole,
  MembershipTier,
  PetCardDto,
  PetGender,
  PetSpecies,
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

interface PawfectMobileContextValue {
  user: AuthUserProfileDto | null;
  accessToken: string | null;
  pets: PetCardDto[];
  selectedPet: PetCardDto;
  selectPet: (petId: string) => void;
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
      // Giữ danh sách mẫu mượt mà khi offline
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
      // Offline demo fallback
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
      // Offline demo fallback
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
    if (accessToken) {
      try {
        const res = await fetch(`${API_BASE}/pets`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            name: params.name,
            species: params.species,
            breed: params.breed,
            weightKg: params.weightKg,
            personalityTags: params.personalityTag ? [params.personalityTag] : ['Đáng yêu'],
          }),
        });
        if (res.ok) {
          const created = (await res.json()) as PetCardDto;
          setPets((prev) => [created, ...prev]);
          setSelectedPetId(created.id);
          return;
        }
      } catch {
        // fallback
      }
    }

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
    if (accessToken) {
      try {
        const res = await fetch(`${API_BASE}/pets/${petId}/weights`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ weightKg }),
        });
        if (res.ok) {
          const updated = (await res.json()) as PetCardDto;
          setPets((prev) => prev.map((p) => (p.id === petId ? updated : p)));
          return;
        }
      } catch {
        // fallback
      }
    }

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
    if (accessToken) {
      try {
        const res = await fetch(`${API_BASE}/pets/${petId}/allergies`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            category: AllergyCategory.FOOD,
            allergenName,
            severity: AllergySeverity.MODERATE,
          }),
        });
        if (res.ok) {
          const updated = (await res.json()) as PetCardDto;
          setPets((prev) => prev.map((p) => (p.id === petId ? updated : p)));
          return;
        }
      } catch {
        // fallback
      }
    }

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
    if (accessToken) {
      try {
        const res = await fetch(`${API_BASE}/pets/${petId}/co-owners/invite`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ relationLabel }),
        });
        if (res.ok) {
          const data = (await res.json()) as { inviteCode: string };
          return data.inviteCode;
        }
      } catch {
        // fallback
      }
    }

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
    if (accessToken) {
      try {
        const res = await fetch(`${API_BASE}/pets/co-owners/accept`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ inviteCode }),
        });
        if (res.ok) {
          const joinedPet = (await res.json()) as PetCardDto;
          setPets((prev) => [joinedPet, ...prev.filter((p) => p.id !== joinedPet.id)]);
          setSelectedPetId(joinedPet.id);
          return `Đã tham gia cùng chăm sóc bé ${joinedPet.name}!`;
        }
      } catch {
        // fallback
      }
    }
    return `Đã liên kết mã mời gia đình ${inviteCode.toUpperCase()} thành công!`;
  };

  return (
    <PawfectMobileContext.Provider
      value={{
        user,
        accessToken,
        pets,
        selectedPet,
        selectPet: setSelectedPetId,
        loginCustomer,
        registerCustomer,
        logoutCustomer,
        createNewPet,
        logNewWeight,
        addFoodAllergy,
        generateFamilyInviteCode,
        joinFamilyByInviteCode,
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
