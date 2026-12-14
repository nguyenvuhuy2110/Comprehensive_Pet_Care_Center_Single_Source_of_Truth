'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  AnalyticsPeriod,
  ServiceReviewDto,
  StaffKpiItemDto,
  UserRole,
} from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';
import {
  FALLBACK_BRANCHES_LIST,
  fetchExecutiveDashboard,
  fetchServiceReviews,
} from '@/lib/analytics-admin-client';
import { getAdminBranchFilter } from '@/lib/live-admin-sync';

function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

export default function StaffKpiReviewsPage() {
  const [period, setPeriod] = useState<AnalyticsPeriod>('30D');
  const [branchId, setBranchId] = useState<string>(() => getAdminBranchFilter() || '');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'GROOMER' | 'VET'>('ALL');
  const [starFilter, setStarFilter] = useState<'ALL' | 'FIVE' | 'ATTENTION'>('ALL');
  const [staffKpis, setStaffKpis] = useState<StaffKpiItemDto[]>([]);
  const [reviews, setReviews] = useState<ServiceReviewDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    const loadKpi = () => {
      Promise.all([
        fetchExecutiveDashboard(period, branchId || undefined),
        fetchServiceReviews(branchId || undefined),
      ]).then(([dash, revList]) => {
        if (active) {
          setStaffKpis(dash.staffKpis);
          setReviews(revList);
          setLoading(false);
        }
      });
    };
    setLoading(true);
    loadKpi();

    const onBranchChanged = () => setBranchId(getAdminBranchFilter() || '');
    window.addEventListener('pawfect:live-update', loadKpi);
    window.addEventListener('pawfect:branch-filter-changed', onBranchChanged);
    return () => {
      active = false;
      window.removeEventListener('pawfect:live-update', loadKpi);
      window.removeEventListener('pawfect:branch-filter-changed', onBranchChanged);
    };
  }, [period, branchId]);

  const filteredStaff = useMemo(() => {
    if (roleFilter === 'ALL') return staffKpis;
    return staffKpis.filter((s) => s.role === roleFilter);
  }, [staffKpis, roleFilter]);

  const filteredReviews = useMemo(() => {
    if (starFilter === 'FIVE') return reviews.filter((r) => r.rating === 5);
    if (starFilter === 'ATTENTION') return reviews.filter((r) => r.rating <= 4);
    return reviews;
  }, [reviews, starFilter]);

  const totalCommissionPoolVnd = useMemo(
    () => filteredStaff.reduce((acc, s) => acc + s.estimatedCommissionVnd, 0),
    [filteredStaff],
  );

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
        {/* Header */}
        <section className="rounded-hero border border-cream-border bg-white p-7 shadow-warm">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-lavender-soft px-4 py-1 text-xs font-extrabold text-cocoa">
                <span>⭐ Nhân Sự &amp; Chất Lượng Dịch Vụ • KPI Minh Bạch</span>
              </div>
              <h1 className="text-2xl font-extrabold text-cocoa md:text-3xl">
                Hiệu Suất Groomer &amp; Bác Sĩ, Hoa Hồng &amp; Phản Hồi Khách Hàng
              </h1>
              <p className="text-sm text-cocoa-latte">
                Tự động tổng hợp số ca hoàn tất, doanh thu mang lại, hoa hồng minh bạch (Groomer
                12% • Bác sĩ 15%) và đánh giá sao xác thực 1 lần/lịch hẹn.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="rounded-full border border-cream-border bg-cream px-4 py-2.5 text-xs font-extrabold text-cocoa outline-none focus:border-peach"
              >
                <option value="">🏢 Toàn chuỗi (3 cơ sở)</option>
                {FALLBACK_BRANCHES_LIST.map((b) => (
                  <option key={b.id} value={b.id}>
                    📍 {b.name}
                  </option>
                ))}
              </select>

              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as AnalyticsPeriod)}
                className="rounded-full border border-cream-border bg-cream px-4 py-2.5 text-xs font-extrabold text-cocoa outline-none focus:border-peach"
              >
                <option value="7D">Kỳ 7 ngày</option>
                <option value="30D">Kỳ 30 ngày</option>
                <option value="90D">Kỳ 90 ngày</option>
                <option value="YTD">Từ đầu năm</option>
              </select>

              <Link
                href="/dashboard"
                className="rounded-full bg-cream-apricot px-4 py-2.5 text-xs font-extrabold text-cocoa hover:bg-peach-soft"
              >
                ← Về Executive Dashboard
              </Link>
            </div>
          </div>

          {/* Bộ lọc vai trò + Tổng quỹ hoa hồng */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-cream-border pt-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'ALL', label: '🐾 Tất cả nhân sự chuyên môn' },
                { key: 'GROOMER', label: '✂️ Chuyên viên Spa (HH 12%)' },
                { key: 'VET', label: '🩺 Bác sĩ Thú y (HH 15%)' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRoleFilter(tab.key as 'ALL' | 'GROOMER' | 'VET')}
                  className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition-all ${
                    roleFilter === tab.key
                      ? 'bg-peach text-white shadow-peach'
                      : 'bg-cream text-cocoa-latte hover:text-cocoa'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="rounded-full bg-mint-soft px-4 py-1.5 text-xs font-extrabold text-mint-dark">
              💰 Quỹ hoa hồng tạm tính kỳ này: {formatVnd(totalCommissionPoolVnd)}
            </div>
          </div>
        </section>

        {loading ? (
          <div className="flex justify-center rounded-chubby border border-cream-border bg-white py-16">
            <PawWalkLoader label="Đang tải bảng KPI nhân sự & đánh giá sao..." />
          </div>
        ) : (
          <>
            {/* Bảng Thẻ KPI Nhân Sự */}
            <section className="grid gap-5 md:grid-cols-2">
              {filteredStaff.map((staff, idx) => {
                const isVet = staff.role === UserRole.VET;
                return (
                  <motion.div
                    key={staff.staffProfileId}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="rounded-chubby border border-cream-border bg-white p-6 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${
                            isVet ? 'bg-mint-soft' : 'bg-peach-soft'
                          }`}
                        >
                          {isVet ? '🩺' : '✂️'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-extrabold text-cocoa">
                              {staff.fullName}
                            </h2>
                            <span className="rounded-full bg-biscuit-soft px-2 py-0.5 text-[11px] font-extrabold text-cocoa">
                              Top #{idx + 1}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-cocoa-latte">
                            {staff.title} • 📍 {staff.branchName}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-biscuit-soft px-3 py-1.5 text-right">
                        <p className="text-sm font-extrabold text-cocoa">⭐ {staff.ratingAvg}</p>
                        <p className="text-[10px] font-bold text-cocoa-latte">
                          {staff.ratingCount} đánh giá ({staff.fiveStarPercent}% 5⭐)
                        </p>
                      </div>
                    </div>

                    {/* Thế mạnh chuyên môn */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {staff.specialties.map((sp) => (
                        <span
                          key={sp}
                          className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-bold text-cocoa-latte"
                        >
                          #{sp}
                        </span>
                      ))}
                    </div>

                    {/* 3 ô số liệu KPI & Hoa hồng */}
                    <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-2xl bg-cream p-3.5 text-center">
                      <div>
                        <p className="text-[11px] font-bold text-cocoa-latte">Số ca hoàn tất</p>
                        <p className="mt-0.5 text-base font-extrabold text-cocoa">
                          {staff.completedAppointments} ca
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-cocoa-latte">Doanh thu tạo ra</p>
                        <p className="mt-0.5 text-sm font-extrabold text-cocoa">
                          {formatVnd(staff.revenueGeneratedVnd)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-mint-dark">
                          Hoa hồng ({staff.commissionRatePercent}%)
                        </p>
                        <p className="mt-0.5 text-sm font-extrabold text-mint-dark">
                          {formatVnd(staff.estimatedCommissionVnd)}
                        </p>
                      </div>
                    </div>

                    {staff.recentHighlightComment && (
                      <p className="mt-3 rounded-2xl border border-cream-border bg-white px-3.5 py-2.5 text-xs italic text-cocoa-latte">
                        💬 &ldquo;{staff.recentHighlightComment}&rdquo;
                      </p>
                    )}
                  </motion.div>
                );
              })}
            </section>

            {/* Dòng Thời Gian Phản Hồi & Đánh Giá Thực Tế Của Khách Hàng */}
            <section className="rounded-chubby border border-cream-border bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-cocoa">
                    💬 Phản Hồi &amp; Đánh Giá Sao Của Khách Hàng Sau Dịch Vụ
                  </h2>
                  <p className="text-xs text-cocoa-latte">
                    Xác thực theo Quy tắc 4.1.4: Chỉ mở khóa cho lịch hẹn đã hoàn tất (COMPLETED)
                    và mỗi buổi chỉ chấm điểm 1 lần duy nhất.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {[
                    { key: 'ALL', label: `Tất cả (${reviews.length})` },
                    { key: 'FIVE', label: '🌟 5 Sao tuyệt đối' },
                    { key: 'ATTENTION', label: '🔎 Cần lưu ý (≤4 Sao)' },
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setStarFilter(f.key as 'ALL' | 'FIVE' | 'ATTENTION')}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                        starFilter === f.key
                          ? 'bg-cocoa text-white'
                          : 'bg-cream text-cocoa-latte hover:text-cocoa'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-3.5">
                {filteredReviews.length === 0 ? (
                  <p className="rounded-2xl bg-cream p-6 text-center text-xs font-bold text-cocoa-latte">
                    Chưa có đánh giá nào khớp bộ lọc hiện tại.
                  </p>
                ) : (
                  filteredReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-2xl border border-cream-border bg-cream p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-lg">
                            {rev.petSpecies === 'CAT' ? '🐱' : '🐶'}
                          </span>
                          <div>
                            <p className="text-sm font-extrabold text-cocoa">
                              {rev.customerName}{' '}
                              <span className="text-xs font-bold text-peach-hover">
                                • Bé {rev.petName}
                              </span>
                            </p>
                            <p className="text-[11px] font-semibold text-cocoa-latte">
                              {rev.serviceName} • Phục vụ bởi:{' '}
                              <strong className="text-cocoa">{rev.staffName}</strong> ({rev.branchName})
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-biscuit-soft px-3 py-1 text-xs font-extrabold text-cocoa">
                            {'⭐'.repeat(rev.rating)} ({rev.rating}/5)
                          </span>
                          <span className="text-[11px] font-semibold text-cocoa-latte">
                            {new Date(rev.createdAt).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                      </div>

                      {rev.comment && (
                        <p className="mt-2.5 rounded-xl bg-white px-3.5 py-2.5 text-xs text-cocoa">
                          {rev.comment}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </AdminPortalNav>
  );
}
