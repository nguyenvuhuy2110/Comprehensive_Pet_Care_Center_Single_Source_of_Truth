'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BedDouble, HeartHandshake, ShieldAlert, Stethoscope } from 'lucide-react';
import { AuthUserProfileDto, LiveCenterSnapshotDto } from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { getStoredAdminUser } from '@/lib/api-client';
import { fetchLiveAdminSnapshot } from '@/lib/live-admin-sync';

export default function VetClinicalWorkspacePage() {
  const [user, setUser] = useState<AuthUserProfileDto | null>(null);
  const [liveSnap, setLiveSnap] = useState<LiveCenterSnapshotDto | null>(null);

  useEffect(() => {
    setUser(getStoredAdminUser());
    const loadVet = () => void fetchLiveAdminSnapshot().then((s) => s && setLiveSnap(s));
    loadVet();
    window.addEventListener('pawfect:live-update', loadVet);
    return () => window.removeEventListener('pawfect:live-update', loadVet);
  }, []);

  const cards = [
    {
      title: 'Buồng Khám Lâm Sàng, Tiếp Nhận SOS & Kê Đơn',
      desc: 'Nhận còi báo động ca cấp cứu SOS đang trên đường tới, lập bệnh án, kê đơn thuốc đồng bộ gia đình & duyệt ảnh tái khám 3 ngày.',
      href: '/vet-clinic',
      icon: ShieldAlert,
      bg: 'bg-berry-soft',
      cta: 'Vào Buồng Khám & Hàng Đợi SOS →',
    },
    {
      title: 'Hồ Sơ Dị Ứng Thuốc/Thức Ăn & Biểu Đồ Cân Nặng',
      desc: 'Tra cứu tiền sử dị ứng nghiêm trọng, lịch sử tiêm chủng và ghi chú lưu ý y tế nội bộ trước khi chỉ định phác đồ.',
      href: '/pets',
      icon: HeartHandshake,
      bg: 'bg-mint-soft',
      cta: 'Tra Cứu Hồ Sơ Bệnh Nhi →',
    },
    {
      title: 'Theo Dõi Sức Khỏe Các Bé Lưu Chuồng Pet Hotel',
      desc: 'Kiểm tra nhật ký ăn uống, tiêu hóa và tâm trạng hàng ngày của các bé đang gửi lưu trú tại cơ sở.',
      href: '/pet-hotel',
      icon: BedDouble,
      bg: 'bg-cream-apricot',
      cta: 'Xem Khu Lưu Trú Nội Trú →',
    },
  ];

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        <section className="rounded-hero border border-cream-border bg-white p-7 shadow-warm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-3.5 py-1 text-xs font-extrabold text-mint-dark">
            <Stethoscope className="h-3.5 w-3.5" />
            Không Gian Chuyên Môn Bác Sĩ Thú Y • Bảo Mật Hồ Sơ Lâm Sàng
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-cocoa">
            Ca trực lâm sàng — {user?.fullName || 'Bác sĩ Thú y'}
          </h1>
          <p className="mt-1 text-sm text-cocoa-latte">
            Giao diện chỉ hiển thị các phân hệ y khoa, cảnh báo dị ứng thuốc, đơn thuốc tương tác và
            cấp cứu khẩn cấp SOS tại <strong>{user?.branchName || 'phòng khám cơ sở'}</strong>.
          </p>
          {liveSnap && (
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-berry-soft/70 px-4 py-3">
                <p className="text-[11px] font-bold text-berry-dark">Ca cấp cứu SOS</p>
                <p className="text-xl font-extrabold text-berry-dark">{liveSnap.sosAlerts.length}</p>
              </div>
              <div className="rounded-2xl bg-mint-soft/70 px-4 py-3">
                <p className="text-[11px] font-bold text-cocoa-latte">Bệnh án lâm sàng</p>
                <p className="text-xl font-extrabold text-cocoa">{liveSnap.medicalRecords.length}</p>
              </div>
              <div className="rounded-2xl bg-cream-apricot px-4 py-3">
                <p className="text-[11px] font-bold text-cocoa-latte">Bé lưu chuồng Hotel</p>
                <p className="text-xl font-extrabold text-cocoa">{liveSnap.hotelSessions.length}</p>
              </div>
            </div>
          )}
        </section>

        <section className="grid gap-5 md:grid-cols-3">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <Link
                key={c.href}
                href={c.href}
                className="group flex flex-col justify-between rounded-chubby border border-cream-border bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-mint hover:shadow-warm"
              >
                <div>
                  <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${c.bg}`}>
                    <Icon className="h-5 w-5 text-cocoa" />
                  </span>
                  <h2 className="mt-4 text-base font-extrabold text-cocoa group-hover:text-mint-dark">
                    {c.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-cocoa-latte">{c.desc}</p>
                </div>
                <span className="mt-4 text-xs font-extrabold text-mint-dark">{c.cta}</span>
              </Link>
            );
          })}
        </section>
      </main>
    </AdminPortalNav>
  );
}
