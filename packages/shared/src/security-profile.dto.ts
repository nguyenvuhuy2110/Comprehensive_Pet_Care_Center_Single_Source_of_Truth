import { z } from 'zod';
import { AuthProvider, MembershipTier, UserRole } from './enums';

// ============================================================================
// GOOGLE OAUTH 2.0 SIGN-IN & PERSISTENT CUSTOMER PROFILE SCHEMAS (v1.2.0)
// ============================================================================

export const GoogleSignInSchema = z.object({
  /**
   * Production Google ID Token (JWT signed by accounts.google.com)
   */
  idToken: z.string().min(10).optional(),
  /**
   * Google OAuth Access Token (when authenticating via Expo AuthSession Web/iOS Proxy)
   */
  googleAccessToken: z.string().min(10).optional(),
  /**
   * Local Dev/Sandbox Quick Google Test Profile (ONLY accepted by server when NODE_ENV !== 'production')
   */
  devMockGoogleProfile: z
    .object({
      googleId: z.string().min(4),
      email: z.string().email(),
      fullName: z.string().min(2),
      avatarUrl: z.string().url().optional().nullable(),
    })
    .optional(),
});
export type GoogleSignInInput = z.infer<typeof GoogleSignInSchema>;

export const UpdateCustomerProfileSchema = z.object({
  fullName: z.string().min(2, 'Vui lòng nhập họ tên đầy đủ').max(100).optional(),
  phone: z
    .string()
    .min(9, 'Số điện thoại cần ít nhất 9 chữ số')
    .max(15)
    .regex(/^[0-9+]+$/, 'Số điện thoại chỉ gồm chữ số')
    .optional(),
  email: z.string().email('Email không hợp lệ').optional().nullable(),
  avatarUrl: z.string().max(500).optional().nullable(),
  birthDate: z.string().datetime().optional().nullable(),
  defaultBranchId: z.string().optional().nullable(),
  notifyMedication: z.boolean().optional(),
  notifySmartPantry: z.boolean().optional(),
  notifySpaRealtime: z.boolean().optional(),
});
export type UpdateCustomerProfileInput = z.infer<typeof UpdateCustomerProfileSchema>;

export const UpsertCustomerAddressSchema = z.object({
  label: z.string().min(2).max(40).default('Nhà riêng'),
  recipientName: z.string().min(2, 'Vui lòng nhập tên người nhận').max(100),
  recipientPhone: z
    .string()
    .min(9, 'Số điện thoại nhận hàng không hợp lệ')
    .max(15)
    .regex(/^[0-9+]+$/, 'Số điện thoại chỉ gồm chữ số'),
  fullAddress: z.string().min(5, 'Vui lòng nhập số nhà, tên đường').max(255),
  wardDistrict: z.string().max(120).optional().nullable(),
  city: z.string().max(80).default('TP. Hồ Chí Minh'),
  note: z.string().max(255).optional().nullable(),
  isDefault: z.boolean().default(false),
});
export type UpsertCustomerAddressInput = z.infer<typeof UpsertCustomerAddressSchema>;

export interface CustomerAddressDto {
  id: string;
  label: string;
  recipientName: string;
  recipientPhone: string;
  fullAddress: string;
  wardDistrict: string | null;
  city: string;
  note: string | null;
  isDefault: boolean;
}

export interface CustomerFullProfileDto {
  id: string;
  phone: string;
  isPhoneVerified: boolean;
  needsPhoneOnboarding: boolean;
  email: string | null;
  googleLinked: boolean;
  authProvider: AuthProvider;
  fullName: string;
  avatarUrl: string | null;
  birthDate: string | null;
  defaultBranchId: string | null;
  defaultBranchName: string | null;
  role: UserRole;
  membershipTier: MembershipTier;
  pawCoins: number;
  notifyMedication: boolean;
  notifySmartPantry: boolean;
  notifySpaRealtime: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  savedAddresses: CustomerAddressDto[];
  stats: {
    ownedPetsCount: number;
    coOwnedPetsCount: number;
    completedSpaAndVetCount: number;
    totalOrdersCount: number;
    activeComboPassesCount: number;
  };
}

// ============================================================================
// STAFF ACCOUNT PROVISIONING & STRICT 4-PORTAL RBAC ISOLATION MATRIX
// ============================================================================

export const CreateStaffAccountSchema = z.object({
  fullName: z.string().min(2).max(100),
  phone: z
    .string()
    .min(9)
    .max(15)
    .regex(/^[0-9+]+$/),
  email: z.string().email().optional().nullable(),
  password: z.string().min(8, 'Mật khẩu nhân sự bắt buộc từ 8 ký tự trở lên').max(100),
  role: z.enum([UserRole.RECEPTIONIST, UserRole.GROOMER, UserRole.VET, UserRole.ADMIN]),
  branchId: z.string().min(1, 'Vui lòng gán chi nhánh công tác cho nhân sự'),
  title: z.string().min(2).max(120),
  specialties: z.array(z.string().max(60)).default([]),
});
export type CreateStaffAccountInput = z.infer<typeof CreateStaffAccountSchema>;

export const UpdateStaffStatusSchema = z.object({
  isActive: z.boolean().optional(),
  branchId: z.string().optional(),
  role: z.enum([UserRole.RECEPTIONIST, UserRole.GROOMER, UserRole.VET, UserRole.ADMIN]).optional(),
  title: z.string().min(2).max(120).optional(),
});
export type UpdateStaffStatusInput = z.infer<typeof UpdateStaffStatusSchema>;

export interface StaffAccountSummaryDto {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  role: UserRole;
  isActive: boolean;
  branchId: string | null;
  branchName: string | null;
  title: string | null;
  specialties: string[];
  ratingAvg: number | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface RoleWorkspacePortalMeta {
  role: Exclude<UserRole, UserRole.CUSTOMER>;
  homePath: string;
  portalTitleVi: string;
  badgeSubtitleVi: string;
  allowedRoutePrefixes: string[];
}

/**
 * Ma trận Cô lập Cổng Tác Nghiệp (4 Isolated Staff/Admin Workspaces):
 * - Mỗi nhân sự đăng nhập chỉ được vào đúng cổng và đúng các route thuộc phạm vi chuyên môn của mình.
 * - Tuyệt đối không cho Groomer/Vet/Lễ tân vào xem Doanh thu chuỗi, Bảng lương hay Sửa hệ thống của Chủ chuỗi!
 */
export const ROLE_PORTAL_ACCESS_MATRIX: Record<
  Exclude<UserRole, UserRole.CUSTOMER>,
  RoleWorkspacePortalMeta
> = {
  [UserRole.ADMIN]: {
    role: UserRole.ADMIN,
    homePath: '/portal/admin',
    portalTitleVi: 'Cổng Điều Hành Chủ Chuỗi',
    badgeSubtitleVi: 'Toàn quyền Quản trị Doanh thu, Nhân sự, Chi nhánh & Kho chuỗi',
    allowedRoutePrefixes: [
      '/portal/admin',
      '/dashboard',
      '/staff-kpi',
      '/staff-accounts',
      '/branches',
      '/inventory',
      '/loyalty',
      '/calendar',
      '/pos-shop',
      '/spa-board',
      '/vet-clinic',
      '/pet-hotel',
      '/pets',
    ],
  },
  [UserRole.RECEPTIONIST]: {
    role: UserRole.RECEPTIONIST,
    homePath: '/portal/reception',
    portalTitleVi: 'Cổng Quầy Lễ Tân & POS',
    badgeSubtitleVi: 'Điều phối lịch cơ sở, Quét QR Sổ tắm, Thu ngân POS & Soạn đơn đón bé',
    allowedRoutePrefixes: [
      '/portal/reception',
      '/calendar',
      '/pos-shop',
      '/pets',
      '/loyalty',
      '/pet-hotel',
    ],
  },
  [UserRole.GROOMER]: {
    role: UserRole.GROOMER,
    homePath: '/portal/groomer',
    portalTitleVi: 'iPad Phòng Tắm & Grooming',
    badgeSubtitleVi: 'Chỉ hiển thị ca tắm được giao, Ghi chú an toàn, Pre-check 30s & Phiếu Bé Ngoan',
    allowedRoutePrefixes: ['/portal/groomer', '/spa-board', '/pets'],
  },
  [UserRole.VET]: {
    role: UserRole.VET,
    homePath: '/portal/vet',
    portalTitleVi: 'Cổng Bác Sĩ Lâm Sàng & SOS',
    badgeSubtitleVi: 'Tiếp nhận cấp cứu SOS, Bệnh án điện tử, Kê đơn thuốc & Duyệt tái khám',
    allowedRoutePrefixes: ['/portal/vet', '/vet-clinic', '/pet-hotel', '/pets'],
  },
};

export function resolveHomePortalForRole(role: UserRole): string {
  if (role === UserRole.CUSTOMER) return '/login?error=customer_use_mobile';
  return ROLE_PORTAL_ACCESS_MATRIX[role].homePath;
}

export function isWebRouteAllowedForRole(pathname: string, role: UserRole): boolean {
  if (role === UserRole.CUSTOMER) return false;
  const cleanPath = pathname.split('?')[0] || '/';
  const meta = ROLE_PORTAL_ACCESS_MATRIX[role];
  return meta.allowedRoutePrefixes.some(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`),
  );
}

/**
 * Bảo mật Chống Thất Thoát Danh Bạ Khách VIP (PII Phone Masking):
 * - Chuyên viên Spa (GROOMER) chỉ cần chăm sóc thú cưng, KHÔNG được phép thấy full SĐT cá nhân của khách
 *   (tự động che thành "0912***678" để ngăn sao chép data khách hàng khi nghỉ việc).
 * - Lễ tân, Bác sĩ trực cấp cứu và Chủ chuỗi được xem SĐT để gọi liên hệ đón bé / cấp cứu.
 */
export function maskCustomerPhoneForRole(phone: string, viewerRole: UserRole): string {
  if (!phone) return '';
  if (viewerRole === UserRole.GROOMER) {
    const trimmed = phone.trim();
    if (trimmed.length <= 6) return '***';
    return `${trimmed.slice(0, 4)}***${trimmed.slice(-3)}`;
  }
  return phone;
}
