'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BedDouble, CalendarDays, HeartHandshake, QrCode, ShoppingBag } from 'lucide-react';
import { AuthUserProfileDto, LiveCenterSnapshotDto } from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { getStoredAdminUser } from '@/lib/api-client';
import { fetchLiveAdminSnapshot } from '@/lib/live-admin-sync';

export default function ReceptionWorkspacePage() {
  const [user, setUser] = useState<AuthUserProfileDto | null>(null);
  const [liveSnap, setLiveSnap] = useState<LiveCenterSnapshotDto | null>(null);

  useEffect(() => {
    setUser(getStoredAdminUser());
    const loadSnap = () => void fetchLiveAdminSnapshot().then((s) => s && setLiveSnap(s));
    loadSnap();
    window.addEventListener('pawfect:live-update', loadSnap);
    return () => window.removeEventListener('pawfect:live-update', loadSnap);
  }, []);

  const cards = [
    {
      title: 'Điều Phối Lịch Hẹn & Check-in Quầy',
      desc: 'Xem lịch đặt trước của đúng cơ sở, sắp xếp bồn tắm trống và xác nhận khách đưa bé tới quầy.',
      href: '/calendar',
      icon: CalendarDays,
      bg: 'bg-peach-soft',
      cta: 'Mở Lịch Lễ Tân →',
    },
    {
      title: 'Bán Hàng POS & Gói Sẵn Đơn Đón Bé (-5%)',
      desc: 'Ưu tiên soạn sẵn túi đồ ăn/cát cho khách sắp đón bé đi Spa ra và sinh mã thanh toán VietQR động.',
      href: '/pos-shop',
      icon: ShoppingBag,
      bg: 'bg-biscuit-soft',
      cta: 'Mở Quầy POS & Đơn →',
    },
    {
      title: 'Quét Mã QR / OTP Đóng Dấu Sổ Tắm Gia Đình',
      desc: 'Quét mã Sổ tắm Combo từ điện thoại của Ba hoặc Mẹ bé để đóng dấu trừ lượt minh bạch 1 chạm.',
      href: '/loyalty',
      icon: QrCode,
      bg: 'bg-lavender-soft',
      cta: 'Mở Máy Quét Sổ Tắm →',
    },
    {
      title: 'Tra Cứu Hồ Sơ Pet ID, Vòng Cổ QR & Dị Ứng',
      desc: 'Kiểm tra nhanh cân nặng, tiền sử dị ứng và gắn ghi chú lưu ý trước khi bàn giao bé vào phòng Spa.',
      href: '/pets',
      icon: HeartHandshake,
      bg: 'bg-mint-soft',
      cta: 'Tra Cứu Hồ Sơ Bé →',
    },
    {
      title: 'Sơ Đồ Chuồng Lưu Trú Pet Hotel VIP',
      desc: 'Theo dõi tình trạng phòng trống/đang lưu trú và phục vụ đơn khách đặt thêm súp thưởng từ xa.',
      href: '/pet-hotel',
      icon: BedDouble,
      bg: 'bg-cream-apricot',
      cta: 'Mở Sơ Đồ Pet Hotel →',
    },
  ];

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <section className="rounded-hero border border-cream-border bg-white p-7 shadow-warm">
          <span className="inline-flex rounded-full bg-peach-soft px-3.5 py-1 text-xs font-extrabold text-peach-hover">
            Quầy Lễ Tân &amp; Thu Ngân POS • Khóa Phạm Vi Theo Cơ Sở Công Tác
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-cocoa">
            Xin chào {user?.fullName || 'Lễ tân ca trực'}!
          </h1>
          <p className="mt-1 text-sm text-cocoa-latte">
            Không gian này được thiết kế tối giản riêng cho màn hình máy tính / iPad tại quầy đón
            khách của <strong>{user?.branchName || 'cơ sở trực thuộc'}</strong> (không hiển thị các
            trang tài chính quản trị chuỗi hay kê đơn bác sĩ).
          </p>
          {liveSnap && (
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-peach-soft/60 px-4 py-3">
                <p className="text-[11px] font-bold text-cocoa-latte">Lịch Spa cơ sở</p>
                <p className="text-xl font-extrabold text-cocoa">{liveSnap.spaAppointments.length}</p>
              </div>
              <div className="rounded-2xl bg-biscuit-soft/70 px-4 py-3">
                <p className="text-[11px] font-bold text-cocoa-latte">Đơn POS / Đón bé</p>
                <p className="text-xl font-extrabold text-cocoa">{liveSnap.orders.length}</p>
              </div>
              <div className="rounded-2xl bg-mint-soft/70 px-4 py-3">
                <p className="text-[11px] font-bold text-cocoa-latte">Thông báo chưa đọc</p>
                <p className="text-xl font-extrabold text-mint-dark">{liveSnap.unreadNotificationCount}</p>
              </div>
            </div>
          )}
        </section>

        <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <Link
                key={c.href}
                href={c.href}
                className="group flex flex-col justify-between rounded-chubby border border-cream-border bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-peach hover:shadow-warm"
              >
                <div>
                  <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${c.bg}`}>
                    <Icon className="h-5 w-5 text-cocoa" />
                  </span>
                  <h2 className="mt-4 text-base font-extrabold text-cocoa group-hover:text-peach-hover">
                    {c.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-cocoa-latte">{c.desc}</p>
                </div>
                <span className="mt-4 text-xs font-extrabold text-peach-hover">{c.cta}</span>
              </Link>
            );
          })}
        </section>
      </main>
    </AdminPortalNav>
  );
}
