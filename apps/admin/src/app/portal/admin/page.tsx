'use client';

import React from 'react';
import Link from 'next/link';
import {
  Award,
  Building2,
  LayoutDashboard,
  Package,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';

export default function OwnerAdminWorkspacePage() {
  const modules = [
    {
      title: 'Executive Dashboard Toàn Chuỗi',
      desc: 'Doanh thu 3 trụ cột (Spa • Thú y • Pet Shop), so sánh các chi nhánh, cảnh báo Churn Risk & xuất CSV Excel.',
      href: '/dashboard',
      icon: LayoutDashboard,
      badge: 'Chỉ Chủ Chuỗi',
      bg: 'bg-biscuit-soft',
    },
    {
      title: 'Bảng Lương, KPI & Đánh Giá Nhân Sự',
      desc: 'Tự động tính quỹ hoa hồng Groomer (12%) & Bác sĩ (15%) dựa trên ca hoàn tất và điểm sao xác thực.',
      href: '/staff-kpi',
      icon: Award,
      badge: 'Chỉ Chủ Chuỗi',
      bg: 'bg-lavender-soft',
    },
    {
      title: 'Quản Lý Tài Khoản & Phân Quyền Nhân Viên',
      desc: 'Cấp tài khoản mới, gán chi nhánh công tác (Branch Scope) hoặc khóa tức thì nhân viên nghỉ việc.',
      href: '/staff-accounts',
      icon: Users,
      badge: 'Bảo mật RBAC',
      bg: 'bg-peach-soft',
    },
    {
      title: 'Cấu Hình Cơ Sở & Công Suất Bồn/Phòng',
      desc: 'Quản lý các cơ sở trong chuỗi, số lượng bồn tắm, bàn cắt tỉa, phòng khám và chuồng khách sạn VIP.',
      href: '/branches',
      icon: Building2,
      badge: 'Đa chi nhánh',
      bg: 'bg-mint-soft',
    },
    {
      title: 'Quản Trị Kho Hàng & Định Mức Tối Thiểu',
      desc: 'Theo dõi xuất-nhập-tồn từng cơ sở, khai báo thành phần dị ứng trên sản phẩm & lịch sử AuditLog.',
      href: '/inventory',
      icon: Package,
      badge: 'Chuỗi bán lẻ',
      bg: 'bg-cream-apricot',
    },
    {
      title: 'Cấu Hình Sổ Tắm Combo, Happy Hour & Voucher',
      desc: 'Thiết lập khung giờ vàng giảm giá ngày thường (-15%), gói Sổ tắm trả trước và tỷ lệ tích Paw Coins.',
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
          <div className="inline-flex items-center gap-2 rounded-full bg-biscuit-soft px-3.5 py-1 text-xs font-extrabold text-cocoa">
            <ShieldCheck className="h-4 w-4 text-peach-hover" />
            <span>Không gian Điều hành Chủ Chuỗi • Cô lập Bảo mật Cấp Cao Nhất</span>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold text-cocoa md:text-3xl">
            Trung Tâm Chỉ Huy &amp; Quản Trị Toàn Hệ Thống Pawfect Care
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm text-cocoa-latte">
            Các số liệu tài chính, biên độ hoa hồng, xuất báo cáo CSV và quyền tạo/khóa nhân viên
            dưới đây chỉ hiển thị duy nhất cho tài khoản <strong>ADMIN</strong>. Lễ tân, Chuyên viên
            Spa và Bác sĩ không thể nhìn thấy hay truy cập các đường dẫn này.
          </p>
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
                    <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${m.bg}`}>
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
