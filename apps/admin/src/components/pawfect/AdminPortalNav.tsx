'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  BedDouble,
  Building2,
  CalendarDays,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Package,
  Scissors,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Ticket,
  Users,
} from 'lucide-react';
import {
  AuthUserProfileDto,
  isWebRouteAllowedForRole,
  resolveHomePortalForRole,
  ROLE_PORTAL_ACCESS_MATRIX,
  UserRole,
} from '@pawfect/shared';
import { clearAdminSession, getStoredAdminUser } from '@/lib/api-client';

interface NavMenuItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

/**
 * Thực đơn Điều hướng Cô Lập Riêng Cho Từng Vai Trò (Isolated Role Menus):
 * - Nhân viên thuộc phòng ban nào CHỈ NHÌN THẤY đúng công cụ tác nghiệp của phòng ban đó!
 */
const ROLE_DEDICATED_MENUS: Record<Exclude<UserRole, UserRole.CUSTOMER>, NavMenuItem[]> = {
  [UserRole.ADMIN]: [
    { href: '/portal/admin', label: 'Bàn Điều Hành', icon: ShieldCheck },
    { href: '/dashboard', label: 'Doanh Thu Chuỗi', icon: LayoutDashboard },
    { href: '/staff-kpi', label: 'KPI & Hoa Hồng', icon: Award },
    { href: '/staff-accounts', label: 'Phân Quyền Nhân Sự', icon: Users },
    { href: '/branches', label: 'Chi Nhánh', icon: Building2 },
    { href: '/inventory', label: 'Kho Chuỗi', icon: Package },
    { href: '/loyalty', label: 'Combo & Khuyến Mãi', icon: Ticket },
  ],
  [UserRole.RECEPTIONIST]: [
    { href: '/portal/reception', label: 'Quầy Lễ Tân', icon: Sparkles },
    { href: '/calendar', label: 'Lịch Hẹn Cơ Sở', icon: CalendarDays },
    { href: '/pos-shop', label: 'Thu Ngân POS & Đơn Đón Bé', icon: ShoppingBag },
    { href: '/loyalty', label: 'Quét QR Sổ Tắm', icon: Ticket },
    { href: '/pets', label: 'Hồ Sơ Pet ID & QR', icon: HeartHandshake },
    { href: '/pet-hotel', label: 'Phòng Lưu Chuồng', icon: BedDouble },
  ],
  [UserRole.GROOMER]: [
    { href: '/portal/groomer', label: 'Ca Trực Phòng Tắm', icon: Sparkles },
    { href: '/spa-board', label: 'Bảng Việc Kanban 5 Bước', icon: Scissors },
    { href: '/pets', label: 'Ghi Chú An Toàn & Mẫu Lông', icon: HeartHandshake },
  ],
  [UserRole.VET]: [
    { href: '/portal/vet', label: 'Buồng Khám Trực', icon: Stethoscope },
    { href: '/vet-clinic', label: 'Hàng Đợi Lâm Sàng & SOS', icon: ShieldAlert },
    { href: '/pet-hotel', label: 'Theo Dõi Lưu Chuồng', icon: BedDouble },
    { href: '/pets', label: 'Hồ Sơ Dị Ứng & Cân Nặng', icon: HeartHandshake },
  ],
};

const ROLE_VISUAL_BADGE: Record<
  Exclude<UserRole, UserRole.CUSTOMER>,
  { label: string; accentClass: string; stripClass: string }
> = {
  [UserRole.ADMIN]: {
    label: 'Chủ Chuỗi • Toàn Quyền',
    accentClass: 'bg-biscuit-soft text-cocoa border border-biscuit',
    stripClass: 'bg-biscuit-soft/70 text-cocoa',
  },
  [UserRole.RECEPTIONIST]: {
    label: 'Lễ Tân & Thu Ngân POS',
    accentClass: 'bg-peach-soft text-peach-hover border border-peach/40',
    stripClass: 'bg-peach-soft/60 text-cocoa',
  },
  [UserRole.GROOMER]: {
    label: 'Chuyên Viên Spa (Ẩn Doanh Thu & SĐT)',
    accentClass: 'bg-lavender-soft text-cocoa border border-lavender/50',
    stripClass: 'bg-lavender-soft/60 text-cocoa',
  },
  [UserRole.VET]: {
    label: 'Bác Sĩ Thú Y Lâm Sàng',
    accentClass: 'bg-mint-soft text-mint-dark border border-mint/50',
    stripClass: 'bg-mint-soft/60 text-cocoa',
  },
};

export function AdminPortalNav({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUserProfileDto | null>(null);
  const [checkedSession, setCheckedSession] = useState(false);
  const [deniedRouteNotice, setDeniedRouteNotice] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredAdminUser();
    if (!stored || stored.role === UserRole.CUSTOMER) {
      clearAdminSession();
      router.replace('/login');
      return;
    }

    // Kiểm tra thêm một lớp ở Client đề phòng đổi tab
    if (!isWebRouteAllowedForRole(pathname, stored.role)) {
      router.replace(`${resolveHomePortalForRole(stored.role)}?denied=${encodeURIComponent(pathname)}`);
      return;
    }

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const denied = params.get('denied');
      setDeniedRouteNotice(denied);
    }

    setUser(stored);
    setCheckedSession(true);
  }, [pathname, router]);

  if (!checkedSession || !user || user.role === UserRole.CUSTOMER) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream text-sm font-bold text-cocoa-latte">
        Đang xác thực quyền truy cập cổng nội bộ...
      </div>
    );
  }

  const staffRole = user.role as Exclude<UserRole, UserRole.CUSTOMER>;
  const portalMeta = ROLE_PORTAL_ACCESS_MATRIX[staffRole];
  const menuItems = ROLE_DEDICATED_MENUS[staffRole];
  const visual = ROLE_VISUAL_BADGE[staffRole];

  return (
    <div className="min-h-screen bg-cream">
      <header className="sticky top-0 z-30 border-b border-cream-border bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <Link href={portalMeta.homePath} className="flex items-center gap-3">
            <img
              src="/logo-3d.png"
              alt="Pawfect Care"
              className="h-11 w-11 rounded-2xl border border-peach-soft object-cover shadow-sm"
            />
            <div>
              <p className="text-base font-extrabold leading-tight text-cocoa">
                {portalMeta.portalTitleVi}
              </p>
              <p className="text-[11px] font-semibold text-cocoa-latte">
                {user.branchName
                  ? `Phạm vi cơ sở: ${user.branchName}`
                  : 'Phạm vi: Toàn chuỗi Pawfect Care'}
              </p>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== portalMeta.homePath && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition-all ${
                    active
                      ? 'bg-peach text-white shadow-peach'
                      : 'text-cocoa-latte hover:bg-cream-apricot hover:text-cocoa'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <div className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${visual.accentClass}`}>
              {user.fullName}
            </div>
            <button
              type="button"
              onClick={() => {
                clearAdminSession();
                setUser(null);
                router.replace('/login');
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-cream-border bg-cream px-3 py-1.5 text-xs font-bold text-cocoa-latte transition hover:border-berry hover:text-berry"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Thoát ca</span>
            </button>
          </div>
        </div>

        <div className={`border-t border-cream-border px-6 py-1.5 text-center text-xs font-semibold ${visual.stripClass}`}>
          <strong>Chế độ Bảo mật Phân quyền ({visual.label}):</strong> {portalMeta.badgeSubtitleVi}
        </div>

        {deniedRouteNotice && (
          <div className="border-t border-berry/30 bg-berry-soft px-6 py-2 text-center text-xs font-extrabold text-berry">
            Đã chặn truy cập trái phép vào đường dẫn &ldquo;{deniedRouteNotice}&rdquo; — Tài khoản{' '}
            {staffRole} chỉ được phép hoạt động trong không gian chuyên môn của mình!
          </div>
        )}
      </header>

      {children}
    </div>
  );
}
