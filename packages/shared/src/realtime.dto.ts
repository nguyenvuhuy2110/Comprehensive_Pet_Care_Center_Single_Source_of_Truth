import {
  BranchSummaryDto,
  PetCardDto,
  StaffAccountSummaryDto,
  UserRole,
} from './index';
import { MedicalRecordCardDto, SosAlertCardDto, BoardingSessionCardDto } from './vet.dto';
import { OrderCardDto } from './shop.dto';
import { SpaAppointmentCardDto } from './spa.dto';

export type RealtimeEventType =
  | 'ACCOUNT_REGISTERED'
  | 'STAFF_ACCOUNT_UPDATED'
  | 'SPA_APPOINTMENT_CREATED'
  | 'SPA_STAGE_UPDATED'
  | 'SPA_PRECHECK_UPDATED'
  | 'SPA_REPORT_CARD_ISSUED'
  | 'SHOP_ORDER_CREATED'
  | 'SHOP_ORDER_UPDATED'
  | 'SOS_EMERGENCY_TRIGGERED'
  | 'SOS_EMERGENCY_UPDATED'
  | 'MEDICAL_RECORD_CREATED'
  | 'MEDICATION_DOSE_TICKED'
  | 'FOLLOWUP_REPLIED'
  | 'HOTEL_UPDATE'
  | 'COMBO_STAMP_SLAMMED'
  | 'SERVICE_REVIEW_CREATED'
  | 'ADMIN_PROMO_BROADCAST'
  | 'PET_PROFILE_UPDATED';

export interface LiveNotificationDto {
  id: string;
  eventType: RealtimeEventType;
  title: string;
  body: string;
  rawCategory: string;
  branchId: string | null;
  branchName: string | null;
  targetUserIds: string[];
  targetRoles: UserRole[];
  actorName: string;
  actorRole: UserRole;
  deepLinkWeb: string | null;
  deepLinkMobile: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface LiveCenterSnapshotDto {
  version: number;
  serverTime: string;
  viewerRole: UserRole;
  viewerBranchId: string | null;
  effectiveBranchFilter: string | null;
  branches: BranchSummaryDto[];
  staffAccounts?: StaffAccountSummaryDto[];
  pets: PetCardDto[];
  spaAppointments: SpaAppointmentCardDto[];
  orders: OrderCardDto[];
  sosAlerts: SosAlertCardDto[];
  medicalRecords: MedicalRecordCardDto[];
  hotelSessions: BoardingSessionCardDto[];
  notifications: LiveNotificationDto[];
  unreadNotificationCount: number;
}

export interface MultiBranchStaffHintItem {
  role: Exclude<UserRole, UserRole.CUSTOMER>;
  branchId: string | null;
  branchShortVi: string;
  labelVi: string;
  phone: string;
  email: string;
  passwordHint: string;
}

/**
 * Kiểm tra xem 1 thông báo Realtime có được phép gửi tới người dùng hiện tại không:
 * - ADMIN: Nhận tất cả sự kiện vận hành của cả 3 cơ sở (hoặc lọc theo cơ sở Admin đang chọn).
 * - RECEPTIONIST / GROOMER / VET: CHỈ nhận thông báo đúng Vai trò VÀ đúng Chi nhánh mình phụ trách (hoặc thông báo toàn chuỗi branchId = null).
 * - CUSTOMER: CHỈ nhận thông báo gửi riêng cho userId của mình (bao gồm Ba/Mẹ đồng sở hữu thú cưng) hoặc thông báo quảng bá chung cho khách.
 */
export function isLiveNotificationVisibleToViewer(params: {
  notif: {
    branchId: string | null;
    targetUserIds: string[];
    targetRoles: UserRole[];
  };
  viewerUserId: string;
  viewerRole: UserRole;
  viewerBranchId: string | null;
  adminBranchFilter?: string | null;
}): boolean {
  const { notif, viewerUserId, viewerRole, viewerBranchId, adminBranchFilter } = params;

  if (viewerRole === UserRole.ADMIN) {
    if (!notif.targetRoles.includes(UserRole.ADMIN)) return false;
    if (adminBranchFilter && notif.branchId && notif.branchId !== adminBranchFilter) {
      return false;
    }
    return true;
  }

  if (viewerRole === UserRole.CUSTOMER) {
    if (notif.targetUserIds.includes(viewerUserId)) return true;
    if (notif.targetUserIds.length === 0 && notif.targetRoles.includes(UserRole.CUSTOMER)) {
      return true;
    }
    return false;
  }

  // Nhân sự cơ sở (RECEPTIONIST / GROOMER / VET): Khóa cứng cả Role lẫn Branch!
  const roleMatched =
    notif.targetRoles.includes(viewerRole) || notif.targetUserIds.includes(viewerUserId);
  if (!roleMatched) return false;

  if (notif.branchId && viewerBranchId && notif.branchId !== viewerBranchId) {
    return false;
  }
  return true;
}
