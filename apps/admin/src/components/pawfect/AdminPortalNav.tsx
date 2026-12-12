'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { AuthUserProfileDto, UserRole } from '@pawfect/shared';
import { clearAdminSession, getStoredAdminUser } from '@/lib/api-client';

const ROLE_BADGE_META: Record<
  UserRole,
  { label: string; emoji: string; pillClass: string; focusHint: string }
> = {
  [UserRole.ADMIN]: {
    label: 'Chủ Chuỗi / Admin',
    emoji: '👑',
    pillClass: 'bg-biscuit-soft text-cocoa',
    focusHint: 'Quản trị toàn chuỗi, cấu hình chi nhánh, kho & nhân sự',
  },
  [UserRole.RECEPTIONIST]: {
    label: 'Lễ Tân & POS',
    emoji: '🛎️',
    pillClass: 'bg-peach-soft text-peach-hover',
    focusHint: 'Đón khách, check-in lịch hẹn, cấp thẻ QR & thu ngân',
  },
  [UserRole.GROOMER]: {
    label: 'Chuyên Viên Spa',
    emoji: '✂️',
    pillClass: 'bg-lavender-soft text-cocoa',
    focusHint: 'Xem ghi chú an toàn trước tắm, tiến trình 5 bước & công thức lông',
  },
  [UserRole.VET]: {
    label: 'Bác Sĩ Thú Y',
    emoji: '🩺',
    pillClass: 'bg-mint-soft text-mint-dark',
    focusHint: 'Theo dõi cân nặng, cảnh báo dị ứng thuốc/thức ăn & bệnh án',
  },
  [UserRole.CUSTOMER]: {
    label: 'Khách Hàng',
    emoji: '🐾',
    pillClass: 'bg-cream-apricot text-cocoa',
    focusHint: 'Chủ nuôi thú cưng',
  },
};

export function AdminPortalNav({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUserProfileDto | null>(null);

  useEffect(() => {
    setUser(getStoredAdminUser());
  }, [pathname]);

  const navItems = [
    { href: '/', label: 'Tổng quan', emoji: '🏠' },
    { href: '/dashboard', label: 'Dashboard Chuỗi', emoji: '📊' },
    { href: '/staff-kpi', label: 'KPI & Đánh giá', emoji: '⭐' },
    { href: '/calendar', label: 'Lịch Lễ tân', emoji: '📅' },
    { href: '/spa-board', label: 'Kanban Spa', emoji: '🫧' },
    { href: '/vet-clinic', label: 'Phòng khám', emoji: '🩺' },
    { href: '/pet-hotel', label: 'Pet Hotel', emoji: '🏡' },
    { href: '/pos-shop', label: 'POS & Đơn', emoji: '🛒' },
    { href: '/inventory', label: 'Kho hàng', emoji: '📦' },
    { href: '/loyalty', label: 'Sổ Combo & Xu', emoji: '🎟️' },
  ];

  const roleMeta = user ? ROLE_BADGE_META[user.role] : null;

  return (
    <div className="min-h-screen bg-cream">
      <header className="sticky top-0 z-30 border-b border-cream-border bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-peach-soft text-xl">
              🐾
            </span>
            <div>
              <p className="text-base font-extrabold leading-tight text-cocoa">Pawfect Care</p>
              <p className="text-[11px] font-semibold text-cocoa-latte">
                Hệ thống Quản trị Chuỗi Thú Cưng
              </p>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-1.5">
            {navItems.map((item) => {
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3.5 py-2 text-xs font-extrabold transition-all ${
                    active
                      ? 'bg-peach text-white shadow-peach'
                      : 'text-cocoa-latte hover:bg-cream-apricot hover:text-cocoa'
                  }`}
                >
                  {item.emoji} {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {user && roleMeta ? (
              <>
                <div className={`rounded-full px-3 py-1 text-xs font-extrabold ${roleMeta.pillClass}`}>
                  {roleMeta.emoji} {user.fullName} ({roleMeta.label})
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.93 }}
                  onClick={() => {
                    clearAdminSession();
                    setUser(null);
                    router.push('/login');
                  }}
                  className="rounded-full border border-cream-border bg-cream px-3 py-1.5 text-xs font-bold text-cocoa-latte hover:text-berry"
                >
                  Đăng xuất
                </motion.button>
              </>
            ) : (
              <Link
                href="/login"
                className="rounded-full bg-mint px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-mint-dark"
              >
                🔐 Đăng nhập phân quyền
              </Link>
            )}
          </div>
        </div>

        {user && roleMeta && (
          <div className="border-t border-cream-border bg-cream-apricot/70 px-6 py-1.5 text-center text-xs font-semibold text-cocoa">
            {roleMeta.emoji} Chế độ làm việc <strong>{roleMeta.label}</strong>: {roleMeta.focusHint}
          </div>
        )}
      </header>

      {children}
    </div>
  );
}
