'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BellRing,
  Building2,
  CalendarDays,
  LayoutDashboard,
  Package,
  Scissors,
  Send,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  Users,
} from 'lucide-react';
import { LiveCenterSnapshotDto } from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import {
  broadcastAdminPromoToCustomersApi,
  fetchLiveCenterSnapshot,
} from '@/lib/live-admin-sync';

export default function OwnerAdminWorkspacePage() {
  const [snapshot, setSnapshot] = useState<LiveCenterSnapshotDto | null>(null);
  const [promoTitle, setPromoTitle] = useState(
    'Ưu đãi VIP từ Chủ chuỗi: Giảm 20% gói Sục Bồn Sữa Thảo Dược tuần này!',
  );
  const [promoBody, setPromoBody] = useState(
    'Áp dụng tại cả 3 cơ sở Quận 1, Thảo Điền & Phú Mỹ Hưng Quận 7. Đặt lịch ngay trên App nhé!',
  );
  const [broadcastToast, setBroadcastToast] = useState<string | null>(null);

  const loadLive = useCallback(async () => {
    const data = await fetchLiveCenterSnapshot();
    if (data) setSnapshot(data);
  }, []);

  useEffect(() => {
    void loadLive();
    const onLive = () => void loadLive();
    window.addEventListener('pawfect:live-update', onLive);
    window.addEventListener('pawfect:branch-filter-changed', onLive);
    return () => {
      window.removeEventListener('pawfect:live-update', onLive);
      window.removeEventListener('pawfect:branch-filter-changed', onLive);
    };
  }, [loadLive]);

  async function handleSendBroadcast(e: React.FormEvent) {
    e.preventDefault();
    if (!promoTitle.trim() || !promoBody.trim()) return;
    await broadcastAdminPromoToCustomersApi({
      title: promoTitle.trim(),
      body: promoBody.trim(),
    });
    setBroadcastToast(
      'Đã bắn thông báo đẩy Realtime tới toàn bộ ứng dụng Mobile của Khách hàng!',
    );
    setTimeout(() => setBroadcastToast(null), 4000);
  }

  const modules = [
    {
      title: 'Executive Dashboard Toàn Chuỗi',
      desc: 'Doanh thu 3 trụ cột (Spa • Thú y • Pet Shop), so sánh 3 cơ sở, Churn Risk & xuất CSV Excel.',
      href: '/dashboard',
      icon: LayoutDashboard,
      badge: 'Tài chính chuỗi',
      bg: 'bg-biscuit-soft',
    },
    {
      title: 'Quản Lý Tài Khoản & Phân Quyền Nhân Sự',
      desc: 'Cấp tài khoản mới, gán/điều chuyển chi nhánh công tác (Quận 1 / Thảo Điền / Quận 7) & khóa tức thì.',
      href: '/staff-accounts',
      icon: Users,
      badge: 'Bảo mật RBAC',
      bg: 'bg-peach-soft',
    },
    {
      title: 'Bảng Lương, KPI & Đánh Giá Nhân Sự',
      desc: 'Quỹ hoa hồng Groomer (12%) & Bác sĩ (15%) dựa trên ca hoàn tất và điểm sao xác thực.',
      href: '/staff-kpi',
      icon: Award,
      badge: 'Nhân sự',
      bg: 'bg-lavender-soft',
    },
    {
      title: 'Giám Sát Lịch Hẹn & Phòng Spa 3 Cơ Sở',
      desc: 'Theo dõi trực tiếp lịch đặt mới từ điện thoại khách và tiến trình tắm 5 bước tại từng cơ sở.',
      href: '/calendar',
      icon: CalendarDays,
      badge: `${snapshot?.spaAppointments.length ?? 3} ca trực tiếp`,
      bg: 'bg-mint-soft',
    },
    {
      title: 'Giám Sát Phòng Khám Thú Y & Cấp Cứu SOS',
      desc: 'Theo dõi ca cấp cứu SOS đang tới, bệnh án điện tử và đơn thuốc trên toàn hệ thống.',
      href: '/vet-clinic',
      icon: ShieldAlert,
      badge: `${snapshot?.sosAlerts.length ?? 0} ca SOS`,
      bg: 'bg-berry-soft',
    },
    {
      title: 'Giám Sát POS, Đơn Hàng & Kho Chuỗi',
      desc: 'Kiểm soát đơn hàng Pet Shop, đối soát VietQR tại quầy Lễ tân và tồn kho tối thiểu từng quận.',
      href: '/pos-shop',
      icon: ShoppingBag,
      badge: `${snapshot?.orders.length ?? 1} đơn hàng`,
      bg: 'bg-cream-apricot',
    },
    {
      title: 'Cấu Hình Cơ Sở & Công Suất Bồn/Phòng',
      desc: 'Quản lý danh sách cơ sở, số bồn tắm, bàn cắt tỉa, phòng khám và chuồng khách sạn VIP.',
      href: '/branches',
      icon: Building2,
      badge: `${snapshot?.branches.length ?? 3} cơ sở`,
      bg: 'bg-mint-soft',
    },
    {
      title: 'Quản Trị Kho Hàng & Định Mức Tối Thiểu',
      desc: 'Xuất-nhập-tồn từng cơ sở, khai báo thành phần dị ứng trên sản phẩm & lịch sử AuditLog.',
      href: '/inventory',
      icon: Package,
      badge: 'Chuỗi bán lẻ',
      bg: 'bg-biscuit-soft',
    },
    {
      title: 'Sổ Tắm Combo, Happy Hour & Khuyến Mãi',
      desc: 'Thiết lập giờ vàng giảm giá (-15%), gói Sổ tắm gia đình và tỷ lệ tích Paw Coins.',
      href: '/loyalty',
      icon: Ticket,
      badge: 'Tăng trưởng',
      bg: 'bg-peach-soft',
    },
  ];

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <section className="rounded-hero border border-cream-border bg-white p-7 shadow-warm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-biscuit-soft px-3.5 py-1 text-xs font-extrabold text-cocoa">
              <ShieldCheck className="h-4 w-4 text-peach-hover" />
              <span>Chủ Chuỗi ADMIN • Quản Trị Tất Cả Cơ Sở &amp; Luồng Thông Báo Realtime</span>
            </div>
            <Link
              href="/spa-board"
              className="inline-flex items-center gap-1.5 rounded-full bg-peach-soft px-3.5 py-1.5 text-xs font-extrabold text-peach-hover hover:bg-peach hover:text-white"
            >
              <Scissors className="h-3.5 w-3.5" />
              Xem trực tiếp Bảng Kanban Phòng Spa →
            </Link>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold text-cocoa md:text-3xl">
            Trung Tâm Chỉ Huy Toàn Hệ Thống Pawfect Care
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm text-cocoa-latte">
            Bạn có thể chọn lọc <strong>Toàn chuỗi (3 cơ sở)</strong> hoặc từng cơ sở riêng trên
            thanh góc phải phía trên để giám sát tức thì mọi lịch hẹn, đơn hàng, ca SOS và nhân sự.
          </p>
        </section>

        {/* KHỐI BẮN THÔNG BÁO REALTIME TỪ ADMIN TỚI ĐIỆN THOẠI KHÁCH HÀNG + DÒNG SỰ KIỆN TRỰC TIẾP */}
        <section className="grid gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleSendBroadcast}
            className="space-y-3 rounded-chubby border border-cream-border bg-white p-6 shadow-sm lg:col-span-5"
          >
            <div className="flex items-center gap-2">
              <Send className="h-4 w-4 text-peach-hover" />
              <h2 className="text-base font-extrabold text-cocoa">
                Phát Thông Báo Realtime Tới Khách Hàng
              </h2>
            </div>
            <p className="text-xs text-cocoa-latte">
              Tin nhắn ưu đãi hoặc thông báo vận hành sẽ bật ngay trên màn hình iPhone của khách
              hàng đang mở ứng dụng.
            </p>
            <input
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              placeholder="Tiêu đề thông báo..."
              className="w-full rounded-2xl border border-cream-border bg-cream px-3.5 py-2.5 text-xs font-bold text-cocoa outline-none focus:border-peach"
            />
            <textarea
              rows={2}
              value={promoBody}
              onChange={(e) => setPromoBody(e.target.value)}
              placeholder="Nội dung chi tiết..."
              className="w-full rounded-2xl border border-cream-border bg-cream p-3 text-xs text-cocoa outline-none focus:border-peach"
            />
            <button
              type="submit"
              className="w-full rounded-full bg-peach py-2.5 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
            >
              Phát Thông Báo Tới Toàn Bộ Khách Hàng Ngay
            </button>
            {broadcastToast && (
              <p className="rounded-xl bg-mint-soft px-3 py-2 text-xs font-extrabold text-mint-dark">
                {broadcastToast}
              </p>
            )}
          </form>

          <div className="rounded-chubby border border-cream-border bg-white p-6 shadow-sm lg:col-span-7">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BellRing className="h-4 w-4 text-mint-dark" />
                <h2 className="text-base font-extrabold text-cocoa">
                  Nhật Ký Hoạt Động Realtime Từ Khách Hàng &amp; Các Cơ Sở
                </h2>
              </div>
              <span className="rounded-full bg-mint-soft px-2.5 py-0.5 text-[11px] font-extrabold text-mint-dark">
                Tự động cập nhật
              </span>
            </div>

            <div className="mt-3 max-h-56 space-y-2.5 overflow-y-auto pr-1">
              {(snapshot?.notifications || []).slice(0, 6).map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl border border-cream-border bg-cream/60 px-3.5 py-2.5"
                >
                  <div className="flex items-center justify-between text-[10px] font-extrabold text-peach-hover">
                    <span>
                      {n.branchName || 'Toàn chuỗi'} • Thực hiện bởi: {n.actorName} ({n.actorRole})
                    </span>
                    <span className="text-cocoa-latte">
                      {new Date(n.createdAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-extrabold text-cocoa">{n.title}</p>
                  <p className="text-[11px] text-cocoa-latte">{n.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.href}
                href={m.href}
                className="group flex flex-col justify-between rounded-chubby border border-cream-border bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-peach hover:shadow-warm"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl ${m.bg}`}
                    >
                      <Icon className="h-5 w-5 text-cocoa" />
                    </span>
                    <span className="rounded-full bg-cream px-3 py-1 text-[11px] font-extrabold text-cocoa-latte">
                      {m.badge}
                    </span>
                  </div>
                  <h2 className="mt-4 text-base font-extrabold text-cocoa group-hover:text-peach-hover">
                    {m.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-cocoa-latte">{m.desc}</p>
                </div>
                <span className="mt-4 text-xs font-extrabold text-peach-hover">
                  Mở phân hệ điều hành →
                </span>
              </Link>
            );
          })}
        </section>
      </main>
    </AdminPortalNav>
  );
}
