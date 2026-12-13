import { z } from 'zod';
import {
  AllergyCategory,
  AllergySeverity,
  CoatLength,
  CoOwnerRole,
  MembershipTier,
  PetGender,
  PetSpecies,
  UserRole,
} from './enums';

// ============================================================================
// AUTHENTICATION SCHEMAS & DTOS
// ============================================================================

export const RegisterCustomerSchema = z.object({
  phone: z
    .string()
    .min(9, 'Số điện thoại không hợp lệ')
    .max(15)
    .regex(/^[0-9+]+$/, 'Số điện thoại chỉ gồm chữ số'),
  email: z.string().email('Email không hợp lệ').optional().nullable(),
  password: z.string().min(6, 'Mật khẩu cần ít nhất 6 ký tự').max(100),
  fullName: z.string().min(2, 'Vui lòng nhập họ tên của bạn').max(100),
});

export const LoginSchema = z.object({
  identifier: z.string().min(3, 'Vui lòng nhập Số điện thoại hoặc Email'),
  password: z.string().min(4, 'Vui lòng nhập mật khẩu'),
});

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(10),
});

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(4),
  newPassword: z.string().min(6, 'Mật khẩu mới cần ít nhất 6 ký tự'),
});

export type RegisterCustomerInput = z.infer<typeof RegisterCustomerSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;

export interface AuthUserProfileDto {
  id: string;
  phone: string;
  email: string | null;
  fullName: string;
  avatarUrl: string | null;
  role: UserRole;
  membershipTier: MembershipTier;
  pawCoins: number;
  branchId?: string | null;
  branchName?: string | null;
  staffTitle?: string | null;
  googleLinked?: boolean;
  needsPhoneOnboarding?: boolean;
  defaultBranchId?: string | null;
}

export interface AuthTokensResponseDto {
  accessToken: string;
  refreshToken: string;
  user: AuthUserProfileDto;
}

// ============================================================================
// BRANCHES & STAFF DTOS
// ============================================================================

export const UpsertBranchSchema = z.object({
  code: z.string().min(2).max(20),
  name: z.string().min(3).max(120),
  phone: z.string().min(9).max(20),
  email: z.string().email().optional().nullable(),
  address: z.string().min(5).max(255),
  city: z.string().default('TP. Hồ Chí Minh'),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  openTime: z.string().default('08:30'),
  closeTime: z.string().default('20:30'),
  lunchStartTime: z.string().optional().nullable(),
  lunchEndTime: z.string().optional().nullable(),
  maxBathTubs: z.number().int().min(1).max(30).default(4),
  maxGroomingTables: z.number().int().min(1).max(30).default(4),
  maxVetRooms: z.number().int().min(1).max(20).default(2),
  maxHotelCages: z.number().int().min(0).max(100).default(12),
  isActive: z.boolean().default(true),
});

export type UpsertBranchInput = z.infer<typeof UpsertBranchSchema>;

export interface BranchSummaryDto {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string | null;
  address: string;
  city: string;
  openTime: string;
  closeTime: string;
  maxBathTubs: number;
  maxGroomingTables: number;
  maxVetRooms: number;
  maxHotelCages: number;
  isActive: boolean;
  staffCount?: number;
}

// ============================================================================
// PET ID, CO-OWNERS ("BA MẸ CÙNG CHĂM"), WEIGHTS, ALLERGIES & QR TAG
// ============================================================================

export const UpdatePetProfileSchema = z.object({
  name: z.string().min(1).max(50).optional(),
  breed: z.string().min(1).max(80).optional(),
  gender: z.nativeEnum(PetGender).optional(),
  birthDate: z.string().datetime().optional().nullable(),
  weightKg: z.number().positive().max(120).optional(),
  coatLength: z.nativeEnum(CoatLength).optional(),
  isNeutered: z.boolean().optional(),
  equippedFrameCode: z.string().optional().nullable(),
  personalityTags: z.array(z.string()).optional(),
  emergencyContactNote: z.string().max(300).optional().nullable(),
});

export const AddPetWeightSchema = z.object({
  weightKg: z.number().positive('Cân nặng phải lớn hơn 0 kg').max(120),
  note: z.string().max(160).optional(),
});

export const AddPetAllergySchema = z.object({
  category: z.nativeEnum(AllergyCategory),
  allergenName: z.string().min(1, 'Vui lòng nhập tên chất gây dị ứng').max(100),
  severity: z.nativeEnum(AllergySeverity).default(AllergySeverity.MODERATE),
  reactionNote: z.string().max(255).optional(),
});

export const InviteCoOwnerSchema = z.object({
  relationLabel: z.string().min(1, 'Ví dụ: Ba, Mẹ, Chị Hai').max(40),
});

export const AcceptCoOwnerInviteSchema = z.object({
  inviteCode: z.string().min(4, 'Mã mời gia đình không hợp lệ').max(40),
});

export const CreatePetInternalNoteSchema = z.object({
  warningTag: z.string().min(2, 'Ví dụ: Sợ máy sấy to').max(80),
  content: z.string().min(3).max(500),
  isPinned: z.boolean().default(true),
});

export const ReportFoundPetGpsSchema = z.object({
  finderName: z.string().max(80).optional(),
  finderPhone: z.string().min(8, 'Vui lòng để lại SĐT để chủ bé liên hệ lại').max(20),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  message: z.string().max(300).optional(),
});

export interface PetWeightPointDto {
  id: string;
  weightKg: number;
  recordedAt: string;
  note?: string | null;
}

export interface PetAllergyDto {
  id: string;
  category: AllergyCategory;
  allergenName: string;
  severity: AllergySeverity;
  reactionNote?: string | null;
}

export interface PetCoOwnerDto {
  id: string;
  relationLabel: string;
  role: CoOwnerRole;
  inviteCode: string;
  acceptedAt?: string | null;
  memberName?: string | null;
  memberPhone?: string | null;
}

export interface PetInternalNoteDto {
  id: string;
  warningTag: string;
  content: string;
  isPinned: boolean;
  authorName: string;
  createdAt: string;
}

export interface PetCardDto {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  name: string;
  species: PetSpecies;
  breed: string;
  gender: PetGender;
  birthDate: string | null;
  weightKg: number;
  coatLength: CoatLength;
  isNeutered: boolean;
  avatarUrl: string | null;
  equippedFrameCode: string | null;
  personalityTags: string[];
  qrTagCode: string;
  emergencyContactNote: string | null;
  weightLogs: PetWeightPointDto[];
  allergies: PetAllergyDto[];
  coOwners: PetCoOwnerDto[];
  unlockedBadges: { code: string; name: string; iconEmoji: string }[];
  preferredStyleSummary?: string | null;
  /**
   * QUY TẮC BẢO MẬT 4.1.5: Chỉ có mặt khi Role là Nhân viên/Bác sĩ/Admin.
   * Luôn là undefined đối với API trả về cho CUSTOMER.
   */
  internalNotes?: PetInternalNoteDto[];
}

export interface PublicPetTagResponseDto {
  qrTagCode: string;
  petName: string;
  species: PetSpecies;
  breed: string;
  gender: PetGender;
  weightKg: number;
  avatarUrl: string | null;
  equippedFrameCode: string | null;
  emergencyContactNote: string | null;
  criticalAllergies: string[];
  familyContacts: {
    label: string;
    displayName: string;
    phone: string;
  }[];
  supportClinics: {
    name: string;
    phone: string;
    address: string;
  }[];
}

export const DEMO_ACCOUNTS_HINT = [
  {
    role: UserRole.ADMIN,
    labelVi: 'Chủ chuỗi (Admin)',
    phone: '0900000001',
    passwordHint: 'Pawfect@123',
    emoji: '👑',
  },
  {
    role: UserRole.RECEPTIONIST,
    labelVi: 'Lễ tân & POS',
    phone: '0900000002',
    passwordHint: 'Pawfect@123',
    emoji: '🛎️',
  },
  {
    role: UserRole.GROOMER,
    labelVi: 'Master Groomer Mai',
    phone: '0900000003',
    passwordHint: 'Pawfect@123',
    emoji: '✂️',
  },
  {
    role: UserRole.VET,
    labelVi: 'BS. Đỗ Hoàng Nam',
    phone: '0900000004',
    passwordHint: 'Pawfect@123',
    emoji: '🩺',
  },
  {
    role: UserRole.CUSTOMER,
    labelVi: 'Mẹ Mochi & Bơ (Khách)',
    phone: '0912345678',
    passwordHint: 'Khachhang@123',
    emoji: '🐶',
  },
] as const;

export const MULTI_BRANCH_STAFF_HINT = [
  {
    role: UserRole.ADMIN,
    branchId: null,
    branchShortVi: 'Toàn chuỗi (3 cơ sở)',
    labelVi: 'Nguyễn Minh Quân (Chủ chuỗi)',
    phone: '0900000001',
    email: 'admin@pawfectcare.vn',
    passwordHint: 'Pawfect@123',
  },
  // Cơ sở Quận 1 (br-q1)
  {
    role: UserRole.RECEPTIONIST,
    branchId: 'br-q1',
    branchShortVi: 'Cơ sở Quận 1',
    labelVi: 'Trần Khánh Linh (Lễ tân Q1)',
    phone: '0900000002',
    email: 'letan.q1@pawfectcare.vn',
    passwordHint: 'Pawfect@123',
  },
  {
    role: UserRole.GROOMER,
    branchId: 'br-q1',
    branchShortVi: 'Cơ sở Quận 1',
    labelVi: 'Lê Ngọc Mai (Groomer Q1)',
    phone: '0900000003',
    email: 'groomer.q1@pawfectcare.vn',
    passwordHint: 'Pawfect@123',
  },
  {
    role: UserRole.VET,
    branchId: 'br-q1',
    branchShortVi: 'Cơ sở Quận 1',
    labelVi: 'BS. Đỗ Hoàng Nam (Thú y Q1)',
    phone: '0900000004',
    email: 'vet.q1@pawfectcare.vn',
    passwordHint: 'Pawfect@123',
  },
  // Cơ sở Thảo Điền (br-td)
  {
    role: UserRole.RECEPTIONIST,
    branchId: 'br-td',
    branchShortVi: 'Cơ sở Thảo Điền',
    labelVi: 'Võ Ngọc Hân (Lễ tân TĐ)',
    phone: '0900000012',
    email: 'letan.td@pawfectcare.vn',
    passwordHint: 'Pawfect@123',
  },
  {
    role: UserRole.GROOMER,
    branchId: 'br-td',
    branchShortVi: 'Cơ sở Thảo Điền',
    labelVi: 'Phạm Minh Khôi (Groomer TĐ)',
    phone: '0900000013',
    email: 'groomer.td@pawfectcare.vn',
    passwordHint: 'Pawfect@123',
  },
  {
    role: UserRole.VET,
    branchId: 'br-td',
    branchShortVi: 'Cơ sở Thảo Điền',
    labelVi: 'BS. Trần Thảo Nguyên (Thú y TĐ)',
    phone: '0900000014',
    email: 'vet.td@pawfectcare.vn',
    passwordHint: 'Pawfect@123',
  },
  // Cơ sở Phú Mỹ Hưng Quận 7 (br-q7)
  {
    role: UserRole.RECEPTIONIST,
    branchId: 'br-q7',
    branchShortVi: 'Cơ sở Quận 7',
    labelVi: 'Đặng Bích Phương (Lễ tân Q7)',
    phone: '0900000022',
    email: 'letan.q7@pawfectcare.vn',
    passwordHint: 'Pawfect@123',
  },
  {
    role: UserRole.GROOMER,
    branchId: 'br-q7',
    branchShortVi: 'Cơ sở Quận 7',
    labelVi: 'Hoàng Tuấn Kiệt (Groomer Q7)',
    phone: '0900000023',
    email: 'groomer.q7@pawfectcare.vn',
    passwordHint: 'Pawfect@123',
  },
  {
    role: UserRole.VET,
    branchId: 'br-q7',
    branchShortVi: 'Cơ sở Quận 7',
    labelVi: 'BS. Vũ Quốc Bảo (Thú y Q7)',
    phone: '0900000024',
    email: 'vet.q7@pawfectcare.vn',
    passwordHint: 'Pawfect@123',
  },
] as const;
