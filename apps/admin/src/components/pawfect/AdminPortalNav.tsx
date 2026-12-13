'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Award,
  BedDouble,
  Bell,
  Building2,
  CalendarDays,
  CheckCheck,
  HeartHandshake,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  Radio,
  Scissors,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import {
  AuthUserProfileDto,
  BranchSummaryDto,
  isWebRouteAllowedForRole,
  LiveNotificationDto,
  resolveHomePortalForRole,
  ROLE_PORTAL_ACCESS_MATRIX,
  UserRole,
} from '@pawfect/shared';
import {
  clearAdminSession,
  FALLBACK_BRANCHES,
  fetchBranches,
  getStoredAccessToken,
  getStoredAdminUser,
} from '@/lib/api-client';
import {
  ADMIN_API_BASE,
  fetchLiveCenterSnapshot,
  getEffectiveAdminBranchFilter,
  markLiveNotificationsReadApi,
  playSoftNotificationChime,
  setAdminGlobalBranchFilter,
} from '@/lib/live-admin-sync';

interface NavMenuItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_DEDICATED_MENUS: Record<Exclude<UserRole, UserRole.CUSTOMER>, NavMenuItem[]> = {
  [UserRole.ADMIN]: [
    { href: '/portal/admin', label: 'Trung Tâm Chỉ Huy', icon: ShieldCheck },
    { href: '/dashboard', label: 'Doanh Thu', icon: LayoutDashboard },
    { href: '/staff-kpi', label: 'KPI & Lương', icon: Award },
    { href: '/staff-accounts', label: 'Nhân Sự & RBAC', icon: Users },
    { href: '/branches', label: 'Cơ Sở', icon: Building2 },
    { href: '/calendar', label: 'Lịch Hẹn', icon: CalendarDays },
    { href: '/spa-board', label: 'Phòng Spa', icon: Scissors },
    { href: '/vet-clinic', label: 'Thú Y & SOS', icon: ShieldAlert },
    { href: '/pos-shop', label: 'POS & Đơn', icon: ShoppingBag },
    { href: '/inventory', label: 'Kho Hàng', icon: Package },
    { href: '/loyalty', label: 'Khuyến Mãi', icon: Ticket },
  ],
  [UserRole.RECEPTIONIST]: [
    { href: '/portal/reception', label: 'Quầy Lễ Tân', icon: Sparkles },
    { href: '/calendar', label: 'Lịch Hẹn Cơ Sở', icon: CalendarDays },
    { href: '/pos-shop', label: 'POS & Đơn Đón Bé', icon: ShoppingBag },
    { href: '/loyalty', label: 'Quét QR Sổ Tắm', icon: Ticket },
    { href: '/pets', label: 'Hồ Sơ Pet ID', icon: HeartHandshake },
    { href: '/pet-hotel', label: 'Lưu Chuồng Hotel', icon: BedDouble },
  ],
  [UserRole.GROOMER]: [
    { href: '/portal/groomer', label: 'Ca Trực Phòng Tắm', icon: Sparkles },
    { href: '/spa-board', label: 'Bảng Kanban 5 Bước', icon: Scissors },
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
    label: 'Chủ Chuỗi • Toàn Quyền Quản Trị 3 Cơ Sở',
    accentClass: 'bg-biscuit-soft text-cocoa border border-biscuit',
    stripClass: 'bg-biscuit-soft/70 text-cocoa',
  },
  [UserRole.RECEPTIONIST]: {
    label: 'Lễ Tân & Thu Ngân POS Cơ Sở',
    accentClass: 'bg-peach-soft text-peach-hover border border-peach/40',
    stripClass: 'bg-peach-soft/60 text-cocoa',
  },
  [UserRole.GROOMER]: {
    label: 'Chuyên Viên Spa Cơ Sở (Ẩn Doanh Thu & Che SĐT)',
    accentClass: 'bg-lavender-soft text-cocoa border border-lavender/50',
    stripClass: 'bg-lavender-soft/60 text-cocoa',
  },
  [UserRole.VET]: {
    label: 'Bác Sĩ Thú Y Cơ Sở',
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

  const [branches, setBranches] = useState<BranchSummaryDto[]>(FALLBACK_BRANCHES);
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>('ALL');
  const [notifications, setNotifications] = useState<LiveNotificationDto[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [bellDrawerOpen, setBellDrawerOpen] = useState<boolean>(false);
  const [liveToast, setLiveToast] = useState<LiveNotificationDto | null>(null);
  const [isRealtimeConnected, setIsRealtimeConnected] = useState<boolean>(false);

  const syncSnapshot = useCallback(async (branchOverride?: string) => {
    const snap = await fetchLiveCenterSnapshot(branchOverride);
    if (snap) {
      setIsRealtimeConnected(true);
      setBranches(snap.branches);
      setNotifications(snap.notifications);
      setUnreadCount(snap.unreadNotificationCount);
    }
  }, []);

  useEffect(() => {
    const stored = getStoredAdminUser();
    if (!stored || stored.role === UserRole.CUSTOMER) {
      clearAdminSession();
      router.replace('/login');
      return;
    }

    if (!isWebRouteAllowedForRole(pathname, stored.role)) {
      router.replace(
        `${resolveHomePortalForRole(stored.role)}?denied=${encodeURIComponent(pathname)}`,
      );
      return;
    }

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      setDeniedRouteNotice(params.get('denied'));
    }

    setUser(stored);
    setSelectedBranchFilter(getEffectiveAdminBranchFilter());
    setCheckedSession(true);

    void fetchBranches().then((list) => {
      if (list.length > 0) setBranches(list);
    });
    void syncSnapshot();
  }, [pathname, router, syncSnapshot]);

  // Kết nối luồng Realtime SSE (<5ms) tới @pawfect/api
  useEffect(() => {
    if (!checkedSession || !user) return;
    const token = getStoredAccessToken();
    if (!token || token.startsWith('local-verified-')) return;

    let es: EventSource | null = null;
    try {
      es = new EventSource(
        `${ADMIN_API_BASE}/live/stream?token=${encodeURIComponent(token)}`,
      );
      es.onopen = () => setIsRealtimeConnected(true);
      es.onmessage = (evt) => {
        setIsRealtimeConnected(true);
        try {
          const parsed = JSON.parse(evt.data) as {
            version: number;
            notification?: LiveNotificationDto | null;
          };
          if (parsed.notification) {
            const isUrgent = parsed.notification.eventType.includes('SOS');
            playSoftNotificationChime(isUrgent);
            setLiveToast(parsed.notification);
            setTimeout(() => {
              setLiveToast((curr) =>
                curr?.id === parsed.notification?.id ? null : curr,
              );
            }, 6500);
          }
          void syncSnapshot();
          window.dispatchEvent(new CustomEvent('pawfect:live-update', { detail: parsed }));
        } catch {
          // ignore malformed keepalive
        }
      };
      es.onerror = () => {
        setIsRealtimeConnected(false);
      };
    } catch {
      // Fallback interval sync
    }

    const fallbackInterval = window.setInterval(() => {
      void syncSnapshot();
    }, 8000);

    return () => {
      es?.close();
      window.clearInterval(fallbackInterval);
    };
  }, [checkedSession, user, syncSnapshot]);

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
      {/* POPUP THÔNG BÁO REALTIME TRƯỢT GÓC TRÊN BÊN PHẢI */}
      {liveToast && (
        <div className="fixed right-5 top-5 z-50 w-96 max-w-[92vw] rounded-2xl border-2 border-peach bg-white p-4 shadow-2xl transition-all">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-peach-soft text-peach-hover">
                <Bell className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-peach-hover">
                  Thông báo Realtime mới • {liveToast.branchName || 'Toàn chuỗi'}
                </p>
                <p className="mt-0.5 text-xs font-extrabold text-cocoa">{liveToast.title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-cocoa-latte">
                  {liveToast.body}
                </p>
                {liveToast.deepLinkWeb && (
                  <button
                    type="button"
                    onClick={() => {
                      const dest = liveToast.deepLinkWeb!;
                      setLiveToast(null);
                      if (isWebRouteAllowedForRole(dest, staffRole)) {
                        router.push(dest);
                      }
                    }}
                    className="mt-1.5 text-[11px] font-extrabold text-peach-hover hover:underline"
                  >
                    Mở xử lý ngay →
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              className="rounded-lg p-1 text-cocoa-latte hover:bg-cream"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* HEADER 2 TẦNG GỌN THOÁNG — KHÔNG BAO GIỜ TRÀN DÒNG */}
      <header className="sticky top-0 z-30 border-b border-cream-border bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          {/* Trái: Logo + Tên Cổng + Trạng Thái Realtime */}
          <Link href={portalMeta.homePath} className="flex items-center gap-3">
            <img
              src="/logo-3d.png"
              alt="Pawfect Care"
              className="h-11 w-11 rounded-2xl border border-peach-soft object-cover shadow-sm"
            />
            <div>
              <div className="flex items-center gap-2">
                <p className="text-base font-extrabold leading-tight text-cocoa">
                  {portalMeta.portalTitleVi}
                </p>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    isRealtimeConnected
                      ? 'bg-mint-soft text-mint-dark'
                      : 'bg-cream text-cocoa-latte'
                  }`}
                >
                  <Radio className="h-3 w-3" />
                  {isRealtimeConnected ? 'Realtime Live' : 'Local Mode'}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-cocoa-latte">
                {portalMeta.badgeSubtitleVi}
              </p>
            </div>
          </Link>

          {/* Phải: Bộ Chuyển Cơ Sở (Cho Admin) hoặc Nhãn Khóa Cơ Sở (Cho Nhân Viên) + Chuông Thông Báo + Hồ Sơ */}
          <div className="flex flex-wrap items-center gap-2">
            {staffRole === UserRole.ADMIN ? (
              <div className="flex items-center gap-1.5 rounded-full border border-peach/40 bg-cream px-3 py-1.5">
                <Building2 className="h-3.5 w-3.5 text-peach-hover" />
                <select
                  value={selectedBranchFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedBranchFilter(val);
                    setAdminGlobalBranchFilter(val);
                    void syncSnapshot(val);
                  }}
                  className="bg-transparent text-xs font-extrabold text-cocoa outline-none"
                >
                  <option value="ALL">Quản lý: Toàn chuỗi ({branches.length} cơ sở)</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      Cơ sở: {b.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cream-border bg-cream px-3 py-1.5 text-xs font-extrabold text-cocoa">
                <Lock className="h-3.5 w-3.5 text-peach-hover" />
                <span>Khóa cơ sở: {user.branchName || 'Cơ sở trực thuộc'}</span>
              </span>
            )}

            {/* Chuông Thông Báo Realtime */}
            <button
              type="button"
              onClick={() => setBellDrawerOpen((v) => !v)}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-cream-border bg-cream text-cocoa transition hover:border-peach hover:bg-peach-soft"
              title="Trung tâm thông báo Realtime"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-berry px-1 text-[10px] font-extrabold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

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

        {/* TẦNG 2: THANH MENU CHỨC NĂNG CUỘN MƯỢT KHÔNG VỠ GIAO DIỆN */}
        <div className="border-t border-cream-border bg-cream/60">
          <nav className="mx-auto flex max-w-6xl items-center gap-1.5 overflow-x-auto px-6 py-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== portalMeta.homePath && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                    active
                      ? 'bg-peach text-white shadow-peach'
                      : 'bg-white text-cocoa-latte hover:bg-cream-apricot hover:text-cocoa'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {deniedRouteNotice && (
          <div className="border-t border-berry/30 bg-berry-soft px-6 py-2 text-center text-xs font-extrabold text-berry">
            Đã chặn truy cập trái phép vào &ldquo;{deniedRouteNotice}&rdquo; — Tài khoản {staffRole}{' '}
            chỉ được phép hoạt động trong không gian &amp; cơ sở chuyên môn của mình!
          </div>
        )}
      </header>

      {/* NGĂN KÉO TRUNG TÂM THÔNG BÁO REALTIME (DRAWER) */}
      {bellDrawerOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/25 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-md flex-col bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-cream-border pb-4">
              <div>
                <h3 className="text-base font-extrabold text-cocoa">
                  Thông Báo Realtime ({unreadCount} mới)
                </h3>
                <p className="text-xs text-cocoa-latte">
                  {staffRole === UserRole.ADMIN
                    ? selectedBranchFilter === 'ALL'
                      ? 'Đang nhận thông báo từ cả 3 cơ sở toàn chuỗi'
                      : `Đang lọc riêng cơ sở ${selectedBranchFilter}`
                    : `Chỉ hiển thị thông báo thuộc ${user.branchName}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      await markLiveNotificationsReadApi();
                      await syncSnapshot();
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-3 py-1.5 text-[11px] font-extrabold text-mint-dark"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Đọc hết
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBellDrawerOpen(false)}
                  className="rounded-full bg-cream p-2 text-cocoa"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
              {notifications.length === 0 ? (
                <p className="py-12 text-center text-xs text-cocoa-latte">
                  Chưa có thông báo vận hành mới cho cơ sở này.
                </p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={async () => {
                      await markLiveNotificationsReadApi(n.id);
                      await syncSnapshot();
                      if (n.deepLinkWeb && isWebRouteAllowedForRole(n.deepLinkWeb, staffRole)) {
                        setBellDrawerOpen(false);
                        router.push(n.deepLinkWeb);
                      }
                    }}
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${
                      n.isRead
                        ? 'border-cream-border bg-cream/40'
                        : 'border-peach bg-peach-soft/25 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-peach-hover">
                        {n.branchName || 'Toàn chuỗi'} • {n.actorRole}
                      </span>
                      <span className="text-[10px] font-semibold text-cocoa-latte">
                        {new Date(n.createdAt).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-extrabold text-cocoa">{n.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-cocoa-latte">{n.body}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {children}
    </div>
  );
}
