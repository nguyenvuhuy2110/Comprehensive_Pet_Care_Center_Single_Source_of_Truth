'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { AnalyticsPeriod, ExecutiveDashboardDto } from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';
import {
  downloadExecutiveCsvReport,
  FALLBACK_BRANCHES_LIST,
  fetchExecutiveDashboard,
} from '@/lib/analytics-admin-client';
import { getAdminBranchFilter, setAdminBranchFilter } from '@/lib/live-admin-sync';

const PERIOD_OPTIONS: { value: AnalyticsPeriod; label: string }[] = [
  { value: '7D', label: '7 ngày qua' },
  { value: '30D', label: '30 ngày qua' },
  { value: '90D', label: 'Quý này (90N)' },
  { value: 'YTD', label: 'Từ đầu năm' },
];

function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

function formatCompactVnd(amount: number): string {
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1)}tr`;
  }
  if (amount >= 1_000) {
    return `${Math.round(amount / 1_000)}k`;
  }
  return `${amount}đ`;
}

export default function ExecutiveDashboardPage() {
  const [period, setPeriod] = useState<AnalyticsPeriod>('30D');
  const [branchId, setBranchId] = useState<string>(() => getAdminBranchFilter() || '');
  const [dashboard, setDashboard] = useState<ExecutiveDashboardDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [hoveredDayIso, setHoveredDayIso] = useState<string | null>(null);
  const [winbackSentIds, setWinbackSentIds] = useState<Record<string, boolean>>({});
  const [exportToast, setExportToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadDash = () => {
      fetchExecutiveDashboard(period, branchId || undefined).then((data) => {
        if (active) {
          setDashboard(data);
          setLoading(false);
        }
      });
    };
    setLoading(true);
    loadDash();

    const onBranchChanged = () => setBranchId(getAdminBranchFilter() || '');
    window.addEventListener('pawfect:live-update', loadDash);
    window.addEventListener('pawfect:branch-filter-changed', onBranchChanged);
    return () => {
      active = false;
      window.removeEventListener('pawfect:live-update', loadDash);
      window.removeEventListener('pawfect:branch-filter-changed', onBranchChanged);
    };
  }, [period, branchId]);

  const maxDailyTotal = useMemo(() => {
    if (!dashboard || dashboard.dailyTrend.length === 0) return 1;
    return Math.max(1, ...dashboard.dailyTrend.map((d) => d.totalVnd));
  }, [dashboard]);

  async function handleExportCsv() {
    if (!dashboard) return;
    await downloadExecutiveCsvReport(dashboard);
    setExportToast('📥 Đã xuất báo cáo quản trị chuẩn Excel (.CSV UTF-8) thành công!');
    setTimeout(() => setExportToast(null), 4000);
  }

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
        {/* Hero Header + Bộ lọc Chi nhánh / Kỳ báo cáo / Xuất CSV */}
        <section className="rounded-hero border border-cream-border bg-white p-7 shadow-warm">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-biscuit-soft px-4 py-1 text-xs font-extrabold text-cocoa">
                <span>👑 Executive Dashboard • Quản Trị Chuỗi Đa Chi Nhánh</span>
              </div>
              <h1 className="text-2xl font-extrabold text-cocoa md:text-3xl">
                Bức Tranh Doanh Thu, Lấp Đầy Spa &amp; Giữ Chân Khách Hàng
              </h1>
              <p className="text-sm text-cocoa-latte">
                Theo dõi thời gian thực cơ cấu 3 trụ cột (Spa • Thú y • Pet Shop), dòng tiền thu
                trước từ Sổ tắm Combo và cảnh báo vận hành toàn chuỗi.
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

              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.94 }}
                onClick={handleExportCsv}
                className="rounded-full bg-peach px-5 py-2.5 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
              >
                📥 Xuất Báo Cáo CSV / Excel
              </motion.button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-cream-border pt-4">
            <div className="flex flex-wrap items-center gap-2">
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPeriod(opt.value)}
                  className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition-all ${
                    period === opt.value
                      ? 'bg-cocoa text-white shadow-sm'
                      : 'bg-cream text-cocoa-latte hover:bg-cream-apricot hover:text-cocoa'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <Link
              href="/staff-kpi"
              className="text-xs font-extrabold text-peach-hover hover:underline"
            >
              ⭐ Xem chi tiết KPI Hoa hồng Groomer/Bác sĩ &amp; Đánh giá Khách hàng →
            </Link>
          </div>

          {exportToast && (
            <div className="mt-4 rounded-2xl bg-mint-soft px-4 py-2.5 text-xs font-bold text-mint-dark">
              {exportToast}
            </div>
          )}
        </section>

        {loading || !dashboard ? (
          <div className="flex justify-center rounded-chubby border border-cream-border bg-white py-16">
            <PawWalkLoader label="Đang tổng hợp số liệu quản trị toàn chuỗi..." />
          </div>
        ) : (
          <>
            {/* 4 Thẻ Chỉ Số Trọng Yếu (KPI Hero Cards) */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-chubby border border-cream-border bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cocoa-latte">Tổng doanh thu thực hiện</span>
                  <span className="rounded-full bg-mint-soft px-2.5 py-0.5 text-[11px] font-extrabold text-mint-dark">
                    +{dashboard.summary.revenueGrowthPercent}%
                  </span>
                </div>
                <p className="mt-2 text-2xl font-extrabold text-cocoa">
                  {formatVnd(dashboard.summary.totalRevenueVnd)}
                </p>
                <p className="mt-1 text-xs text-cocoa-latte">
                  {dashboard.summary.completedAppointmentsCount} ca dịch vụ •{' '}
                  {dashboard.summary.completedOrdersCount} đơn Shop
                </p>
              </div>

              <div className="rounded-chubby border border-cream-border bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cocoa-latte">
                    Thu trước Sổ Tắm Combo
                  </span>
                  <span className="text-lg">🎟️</span>
                </div>
                <p className="mt-2 text-2xl font-extrabold text-cocoa">
                  {formatVnd(dashboard.summary.comboUpfrontCashflowVnd)}
                </p>
                <p className="mt-1 text-xs text-cocoa-latte">
                  Dòng tiền trả trước khóa chân khách trung thành
                </p>
              </div>

              <div className="rounded-chubby border border-cream-border bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cocoa-latte">
                    Tỷ lệ lấp đầy bồn/bàn Spa
                  </span>
                  <span className="text-lg">🫧</span>
                </div>
                <p className="mt-2 text-2xl font-extrabold text-cocoa">
                  {dashboard.summary.spaSlotOccupancyPercent}%
                </p>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-cream">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${dashboard.summary.spaSlotOccupancyPercent}%` }}
                    transition={{ duration: 0.7 }}
                    className="h-full rounded-full bg-peach"
                  />
                </div>
              </div>

              <div className="rounded-chubby border border-cream-border bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cocoa-latte">
                    Điểm hài lòng &amp; Cảnh báo
                  </span>
                  <span className="text-lg">⭐</span>
                </div>
                <p className="mt-2 text-2xl font-extrabold text-cocoa">
                  {dashboard.summary.averageStarRating} / 5.0
                </p>
                <p className="mt-1 text-xs font-bold text-peach-hover">
                  {dashboard.summary.activeChurnRiskCount} khách vắng &gt;45N •{' '}
                  {dashboard.summary.lowStockAlertCount} mã sắp hết kho
                </p>
              </div>
            </section>

            {/* Biểu đồ Cột chồng Theo Ngày & Cơ cấu 3 Trụ cột */}
            <section className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-chubby border border-cream-border bg-white p-6 shadow-sm lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-cocoa">
                      📈 Xu Hướng Doanh Thu 3 Trụ Cột Theo Ngày
                    </h2>
                    <p className="text-xs text-cocoa-latte">
                      Di chuột lên từng cột ngày để xem chi tiết Spa • Thú y • Smart Pet Shop
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-bold text-cocoa">
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-full bg-peach" /> Spa
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-full bg-mint" /> Thú y
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-2.5 w-2.5 rounded-full bg-biscuit" /> Shop
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex h-56 items-end justify-between gap-2 border-b border-cream-border pb-2 pt-6">
                  {dashboard.dailyTrend.map((pt) => {
                    const totalPct = Math.max(8, Math.round((pt.totalVnd / maxDailyTotal) * 100));
                    const spaShare = pt.totalVnd > 0 ? (pt.spaVnd / pt.totalVnd) * 100 : 34;
                    const vetShare = pt.totalVnd > 0 ? (pt.vetVnd / pt.totalVnd) * 100 : 33;
                    const shopShare = Math.max(0, 100 - spaShare - vetShare);
                    const isHovered = hoveredDayIso === pt.isoDate;

                    return (
                      <div
                        key={pt.isoDate}
                        onMouseEnter={() => setHoveredDayIso(pt.isoDate)}
                        onMouseLeave={() => setHoveredDayIso(null)}
                        className="relative flex h-full flex-1 flex-col items-center justify-end"
                      >
                        {isHovered && (
                          <div className="pointer-events-none absolute -top-14 z-20 w-40 rounded-2xl border border-cream-border bg-cocoa p-2.5 text-[11px] font-bold text-white shadow-lg">
                            <p className="text-biscuit">
                              Ngày {pt.dateLabel}: {formatCompactVnd(pt.totalVnd)}
                            </p>
                            <p>🫧 Spa: {formatCompactVnd(pt.spaVnd)}</p>
                            <p>🩺 Thú y: {formatCompactVnd(pt.vetVnd)}</p>
                            <p>🛍️ Shop: {formatCompactVnd(pt.shopVnd)}</p>
                          </div>
                        )}
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${totalPct}%` }}
                          transition={{ duration: 0.55 }}
                          className="flex w-full max-w-[34px] flex-col overflow-hidden rounded-t-2xl shadow-sm"
                        >
                          <div
                            style={{ height: `${shopShare}%` }}
                            className="w-full bg-biscuit transition-opacity hover:opacity-90"
                          />
                          <div
                            style={{ height: `${vetShare}%` }}
                            className="w-full bg-mint transition-opacity hover:opacity-90"
                          />
                          <div
                            style={{ height: `${spaShare}%` }}
                            className="w-full bg-peach transition-opacity hover:opacity-90"
                          />
                        </motion.div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2 flex justify-between gap-2">
                  {dashboard.dailyTrend.map((pt) => (
                    <span
                      key={pt.isoDate}
                      className="flex-1 text-center text-[11px] font-bold text-cocoa-latte"
                    >
                      {pt.dateLabel}
                    </span>
                  ))}
                </div>
              </div>

              {/* Cơ cấu 3 trụ cột */}
              <div className="rounded-chubby border border-cream-border bg-white p-6 shadow-sm">
                <h2 className="text-lg font-extrabold text-cocoa">🎯 Cơ Cấu 3 Trụ Cột</h2>
                <p className="text-xs text-cocoa-latte">
                  Tỷ trọng đóng góp doanh thu hệ sinh thái khép kín
                </p>

                <div className="mt-5 space-y-4">
                  {dashboard.pillarBreakdown.map((p) => (
                    <div
                      key={p.pillar}
                      style={{ backgroundColor: p.pastelColorHex }}
                      className="rounded-2xl p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-cocoa">
                          {p.iconEmoji} {p.labelVi}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-cocoa">
                          {p.sharePercent}%
                        </span>
                      </div>
                      <p className="mt-1.5 text-lg font-extrabold text-cocoa">
                        {formatVnd(p.revenueVnd)}
                      </p>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/80">
                        <div
                          style={{
                            width: `${p.sharePercent}%`,
                            backgroundColor: p.accentColorHex,
                          }}
                          className="h-full rounded-full"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Bảng So Sánh Giữa Các Chi Nhánh Trong Chuỗi */}
            <section className="rounded-chubby border border-cream-border bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-cocoa">
                    🏢 Bảng Xếp Hạng &amp; So Sánh Các Cơ Sở Trong Chuỗi
                  </h2>
                  <p className="text-xs text-cocoa-latte">
                    Đối chiếu hiệu suất khai thác bồn tắm, phòng khám và cửa hàng bán lẻ giữa các
                    quận
                  </p>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-cream-border text-cocoa-latte">
                      <th className="pb-3 font-extrabold">Chi nhánh</th>
                      <th className="pb-3 font-extrabold">Tổng doanh thu</th>
                      <th className="pb-3 font-extrabold">🫧 Spa</th>
                      <th className="pb-3 font-extrabold">🩺 Thú y &amp; Hotel</th>
                      <th className="pb-3 font-extrabold">🛍️ Pet Shop</th>
                      <th className="pb-3 font-extrabold">🎟️ Combo thu trước</th>
                      <th className="pb-3 font-extrabold">Lấp đầy Spa</th>
                      <th className="pb-3 font-extrabold">Đánh giá</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-border">
                    {dashboard.branchComparison.map((b) => (
                      <tr key={b.branchId} className="hover:bg-cream/60">
                        <td className="py-3.5 font-extrabold text-cocoa">
                          <span className="mr-1.5 rounded-lg bg-peach-soft px-2 py-0.5 text-[11px] text-peach-hover">
                            {b.branchCode}
                          </span>
                          {b.branchName}
                        </td>
                        <td className="py-3.5 font-extrabold text-cocoa">
                          {formatVnd(b.totalRevenueVnd)}
                        </td>
                        <td className="py-3.5 font-semibold text-cocoa-latte">
                          {formatCompactVnd(b.spaVnd)}
                        </td>
                        <td className="py-3.5 font-semibold text-cocoa-latte">
                          {formatCompactVnd(b.vetVnd)}
                        </td>
                        <td className="py-3.5 font-semibold text-cocoa-latte">
                          {formatCompactVnd(b.shopVnd)}
                        </td>
                        <td className="py-3.5 font-bold text-mint-dark">
                          {formatCompactVnd(b.comboCashflowVnd)}
                        </td>
                        <td className="py-3.5 font-extrabold text-cocoa">{b.occupancyPercent}%</td>
                        <td className="py-3.5 font-extrabold text-cocoa">⭐ {b.avgRating}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Cột Đôi: Khách Hàng Lâu Chưa Quay Lại (Churn Risk) + Mặt Hàng Bán Chạy & Sắp Hết Kho */}
            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-chubby border border-cream-border bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-extrabold text-cocoa">
                      💌 Khách Hàng Lâu Chưa Quay Lại (Churn Risk)
                    </h2>
                    <p className="text-xs text-cocoa-latte">
                      Vắng mặt trên 45 ngày — gợi ý ưu đãi cá nhân hóa để kéo bé quay lại Spa
                    </p>
                  </div>
                  <span className="rounded-full bg-peach-soft px-3 py-1 text-xs font-extrabold text-peach-hover">
                    {dashboard.churnRiskCustomers.length} khách
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {dashboard.churnRiskCustomers.map((c) => {
                    const sent = Boolean(winbackSentIds[c.customerId]);
                    return (
                      <div
                        key={c.customerId}
                        className="rounded-2xl border border-cream-border bg-cream p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-extrabold text-cocoa">
                              {c.fullName}{' '}
                              <span className="text-xs font-semibold text-cocoa-latte">
                                ({c.phone})
                              </span>
                            </p>
                            <p className="text-xs font-bold text-peach-hover">
                              🐾 Bé: {c.petNames.join(', ')} • Đã {c.daysSinceLastVisit} ngày chưa
                              ghé
                            </p>
                          </div>
                          <span className="rounded-full bg-biscuit-soft px-2.5 py-0.5 text-[11px] font-extrabold text-cocoa">
                            Chi tiêu: {formatCompactVnd(c.lifetimeSpendVnd)}
                          </span>
                        </div>
                        <p className="mt-2 rounded-xl bg-white px-3 py-2 text-xs text-cocoa">
                          🎁 <strong>Gợi ý:</strong> {c.suggestedWinbackOfferVi}
                        </p>
                        <div className="mt-2.5 flex justify-end">
                          <button
                            type="button"
                            disabled={sent}
                            onClick={() =>
                              setWinbackSentIds((prev) => ({ ...prev, [c.customerId]: true }))
                            }
                            className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                              sent
                                ? 'bg-mint-soft text-mint-dark'
                                : 'bg-peach text-white hover:bg-peach-hover'
                            }`}
                          >
                            {sent ? '✓ Đã gửi thông báo ưu đãi về App' : '📲 Gửi Ưu Đãi Kéo Khách'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-6">
                {/* Top sản phẩm bán chạy */}
                <div className="rounded-chubby border border-cream-border bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-extrabold text-cocoa">
                      🏆 Top Mặt Hàng Bán Chạy Toàn Chuỗi
                    </h2>
                    <Link
                      href="/inventory"
                      className="text-xs font-extrabold text-peach-hover hover:underline"
                    >
                      Quản lý kho →
                    </Link>
                  </div>
                  <div className="mt-4 space-y-3">
                    {dashboard.topProducts.map((prd, index) => (
                      <div
                        key={prd.productId}
                        className="flex items-center justify-between rounded-2xl border border-cream-border bg-cream px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-biscuit-soft text-xs font-extrabold text-cocoa">
                            #{index + 1}
                          </span>
                          <div>
                            <p className="text-xs font-extrabold text-cocoa">{prd.name}</p>
                            <p className="text-[11px] text-cocoa-latte">
                              {prd.categoryName} • Đã bán {prd.unitsSold} sản phẩm
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-cocoa">
                          {formatCompactVnd(prd.revenueVnd)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Cảnh báo sắp hết kho */}
                <div className="rounded-chubby border border-cream-border bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-extrabold text-cocoa">
                    🚨 Cảnh Báo Tồn Kho Chạm Ngưỡng Tối Thiểu
                  </h2>
                  <div className="mt-3 space-y-2.5">
                    {dashboard.lowStockItems.length === 0 ? (
                      <p className="text-xs text-mint-dark">
                        ✓ Toàn bộ mặt hàng tại các chi nhánh đều đủ định mức an toàn.
                      </p>
                    ) : (
                      dashboard.lowStockItems.map((item) => (
                        <div
                          key={`${item.branchId}-${item.productId}`}
                          className="flex items-center justify-between rounded-2xl bg-peach-soft/60 px-4 py-3"
                        >
                          <div>
                            <p className="text-xs font-extrabold text-cocoa">{item.productName}</p>
                            <p className="text-[11px] font-semibold text-cocoa-latte">
                              📍 {item.branchName} • SKU: {item.sku}
                            </p>
                          </div>
                          <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-peach-hover">
                            Còn {item.quantity} / Ngưỡng {item.lowStockThreshold}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </AdminPortalNav>
  );
}
