'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CustomerComboPassCardDto,
  MEMBERSHIP_TIERS_CATALOG,
  ServiceCategory,
} from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import {
  createVoucherApi,
  DEFAULT_AVATAR_BADGES,
  FALLBACK_ACTIVE_PASSES,
  FALLBACK_COMBO_PACKAGES,
  FALLBACK_HAPPY_HOUR_RULES,
  FALLBACK_VOUCHERS,
  fetchLoyaltyLiveState,
  redeemComboQrStampApi,
  saveHappyHourRuleApi,
} from '@/lib/loyalty-admin-client';

export default function AdminLoyaltyAndCombosPage() {
  const [passes, setPasses] = useState<CustomerComboPassCardDto[]>(FALLBACK_ACTIVE_PASSES);
  const [qrInput, setQrInput] = useState('STAMP-MOCHI-8899');
  const [happyHours, setHappyHours] = useState(FALLBACK_HAPPY_HOUR_RULES);
  const [vouchers, setVouchers] = useState(FALLBACK_VOUCHERS);

  const [hhPercent, setHhPercent] = useState(15);
  const [hhStart, setHhStart] = useState('09:00');
  const [hhEnd, setHhEnd] = useState('14:00');

  const [voucherCode, setVoucherCode] = useState('BOSS100K');
  const [voucherTitle, setVoucherTitle] = useState('Giảm 100.000đ Trọn Gói Cắt Tỉa Tạo Kiểu');
  const [voucherCoins, setVoucherCoins] = useState(140);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadLive = () => {
      void fetchLoyaltyLiveState().then((res) => {
        if (res.passes.length > 0) setPasses(res.passes);
        if (res.happyHours.length > 0) setHappyHours(res.happyHours);
        if (res.vouchers.length > 0) setVouchers(res.vouchers);
      });
    };
    loadLive();
    window.addEventListener('pawfect:live-update', loadLive);
    return () => window.removeEventListener('pawfect:live-update', loadLive);
  }, []);

  const activePass =
    passes.find((p) => p.passQrCode.toUpperCase() === qrInput.trim().toUpperCase()) ||
    passes[0];

  async function handleRedeemStampQr(e: React.FormEvent) {
    e.preventDefault();
    if (!activePass) return;
    if (activePass.usedSessions >= activePass.totalSessions) {
      setToast('⚠️ Sổ tắm này đã đóng đủ toàn bộ các ô dấu chân!');
      return;
    }

    await redeemComboQrStampApi(activePass.passQrCode);
    const nextUsed = activePass.usedSessions + 1;

    setPasses((prev) =>
      prev.map((p) =>
        p.id === activePass.id
          ? {
              ...p,
              usedSessions: nextUsed,
              remainingSessions: p.totalSessions - nextUsed,
            }
          : p,
      ),
    );
    setToast(
      `🐾 CỘP! Đã quét mã ${activePass.passQrCode} trừ 1 buổi tắm cho bé ${activePass.petName} (Đã dùng ${nextUsed}/${activePass.totalSessions} buổi — thông báo đã gửi về cả máy Ba & Mẹ)!`,
    );
  }

  async function handleUpdateHappyHour(e: React.FormEvent) {
    e.preventDefault();
    await saveHappyHourRuleApi({
      name: `Khung Giờ Vàng Thảnh Thơi (-${hhPercent}%)`,
      daysOfWeek: [2, 3, 4],
      startTime: hhStart,
      endTime: hhEnd,
      discountPercent: hhPercent,
      appliesToCategories: [ServiceCategory.SPA_BATH, ServiceCategory.SPA_GROOMING],
      isActive: true,
    });
    setHappyHours([
      {
        id: 'hh-updated',
        name: `Khung Giờ Vàng Thảnh Thơi (-${hhPercent}%)`,
        daysOfWeek: [2, 3, 4],
        startTime: hhStart,
        endTime: hhEnd,
        discountPercent: hhPercent,
        appliesToCategories: [ServiceCategory.SPA_BATH, ServiceCategory.SPA_GROOMING],
        isActive: true,
      },
    ]);
    setToast(
      `⚡ Đã cập nhật quy tắc Happy Hour: Tự động giảm ${hhPercent}% trên lịch đặt Spa khung ${hhStart}–${hhEnd} Thứ 3 đến Thứ 5!`,
    );
  }

  async function handleAddVoucher(e: React.FormEvent) {
    e.preventDefault();
    await createVoucherApi({
      code: voucherCode,
      title: voucherTitle,
      discountAmountVnd: 100000,
      minOrderVnd: 300000,
      coinCost: voucherCoins,
      validDays: 60,
    });
    setVouchers((prev) => [
      { code: voucherCode.toUpperCase(), title: voucherTitle, coinCost: voucherCoins },
      ...prev,
    ]);
    setToast(`🎁 Đã mở mã ưu đãi "${voucherCode.toUpperCase()}" trên Quầy Đổi Xu Paw Coins!`);
  }

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div>
          <h1 className="text-2xl font-extrabold text-cocoa md:text-3xl">
            🎟️ Quét Sổ Tắm Combo QR, Cấu Hình Happy Hour &amp; Tích Xu Paw Coins
          </h1>
          <p className="mt-1 text-sm text-cocoa-latte">
            Quét mã trừ lượt Sổ tắm tại quầy Check-in (hỗ trợ cả mã từ đồng chủ nuôi gia đình), điều
            tiết khách ngày thường bằng Happy Hour và quản lý Huy hiệu Dũng sĩ.
          </p>
        </div>

        {toast && (
          <div className="mt-5 rounded-2xl bg-mint-soft px-4 py-3 text-xs font-extrabold text-mint-dark">
            {toast}
          </div>
        )}

        {/* KHỐI 1: QUẦY LỄ TÂN QUÉT MÃ QR SỔ TẮM ĐÓNG DẤU CHÂN "CỘP!" */}
        <section className="mt-6 rounded-hero border-2 border-peach bg-white p-6 shadow-warm">
          <div className="grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleRedeemStampQr} className="space-y-3.5 lg:col-span-5">
              <span className="rounded-full bg-peach-soft px-3 py-1 text-xs font-extrabold text-peach-hover">
                🛎️ BÀN CHECK-IN LỄ TÂN • QUÉT QR SỔ TẮM
              </span>
              <h2 className="text-xl font-extrabold text-cocoa">
                Đóng Con Dấu Chân Trừ Lượt Minh Bạch
              </h2>
              <p className="text-xs leading-relaxed text-cocoa-latte">
                Chấp nhận mã QR xuất trình từ cả Chủ chính lẫn thành viên{' '}
                <strong>&quot;Ba Mẹ Cùng Chăm&quot;</strong>. Nếu lịch hẹn bị hủy hợp lệ, hệ thống tự
                hoàn trả lại ô dấu chân!
              </p>

              <input
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="Quét hoặc nhập mã STAMP-MOCHI-8899..."
                className="w-full rounded-2xl border border-cream-border bg-cream px-4 py-3 font-mono text-sm font-extrabold text-cocoa outline-none focus:border-peach"
                required
              />

              <motion.button
                type="submit"
                whileTap={{ scale: 0.94 }}
                className="w-full rounded-full bg-peach py-3.5 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
              >
                🐾 Quét QR &amp; Đóng Con Dấu Chân &quot;CỘP!&quot;
              </motion.button>
            </form>

            {/* Thẻ Phiếu 12 Ô Dấu Chân Trực Quan */}
            {activePass && (
              <div className="rounded-chubby border border-cream-border bg-cream-apricot p-5 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-cocoa">{activePass.comboName}</p>
                    <p className="text-xs text-cocoa-latte">
                      Bé: <strong className="text-cocoa">{activePass.petName}</strong> • Chủ:{' '}
                      {activePass.ownerName}
                    </p>
                    {activePass.familyCoOwnersAllowed.length > 0 && (
                      <p className="mt-0.5 text-[11px] font-bold text-mint-dark">
                        👨‍👩‍👧 Đồng chủ nuôi được phép quét đón:{' '}
                        {activePass.familyCoOwnersAllowed.join(', ')}
                      </p>
                    )}
                  </div>
                  <span className="rounded-full bg-white px-3.5 py-1 text-xs font-extrabold text-peach-hover shadow-sm">
                    Còn {activePass.remainingSessions}/{activePass.totalSessions} buổi
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-6 gap-2.5">
                  {Array.from({ length: activePass.totalSessions }).map((_, idx) => {
                    const stamped = idx < activePass.usedSessions;
                    const isBonusSlot = idx >= activePass.totalSessions - 2;
                    return (
                      <div
                        key={idx}
                        className={`flex aspect-square flex-col items-center justify-center rounded-2xl border-2 border-dashed ${
                          isBonusSlot
                            ? 'border-biscuit bg-biscuit-soft/70'
                            : 'border-cream-border bg-white'
                        }`}
                      >
                        <AnimatePresence>
                          {stamped ? (
                            <motion.span
                              key={`slam-${idx}`}
                              initial={{ scale: 2.4, opacity: 0, rotate: -20 }}
                              animate={{ scale: 1, opacity: 1, rotate: -8 }}
                              transition={{ type: 'spring', stiffness: 330, damping: 11 }}
                              className="flex h-10 w-10 items-center justify-center rounded-full bg-peach-soft text-xl shadow-sm"
                            >
                              🐾
                            </motion.span>
                          ) : (
                            <span className="text-[10px] font-extrabold text-cocoa-sand">
                              {isBonusSlot ? '🎁 TẶNG' : `Ô ${idx + 1}`}
                            </span>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* KHỐI 2: CẤU HÌNH HAPPY HOUR & DANH MỤC GÓI COMBO */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleUpdateHappyHour}
            className="space-y-4 rounded-chubby border border-cream-border bg-white p-6 shadow-warm"
          >
            <h2 className="text-lg font-extrabold text-cocoa">
              ⚡ Cấu Hình Giờ Thấp Điểm Happy Hour Tự Động
            </h2>
            {happyHours.map((rule) => (
              <div
                key={rule.id}
                className="rounded-2xl bg-biscuit-soft p-3.5 text-xs font-bold text-cocoa"
              >
                ● Đang bật: <strong>{rule.name}</strong> ({rule.startTime} – {rule.endTime}, Thứ 3 →
                Thứ 5)
              </div>
            ))}

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-cocoa">Giờ bắt đầu</label>
                <input
                  value={hhStart}
                  onChange={(e) => setHhStart(e.target.value)}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-bold text-cocoa"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-cocoa">Giờ kết thúc</label>
                <input
                  value={hhEnd}
                  onChange={(e) => setHhEnd(e.target.value)}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-bold text-cocoa"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-cocoa">Mức giảm (%)</label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={hhPercent}
                  onChange={(e) => setHhPercent(Number(e.target.value))}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-extrabold text-peach-hover"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-biscuit py-2.5 text-xs font-extrabold text-cocoa hover:opacity-90"
            >
              ⚡ Lưu Quy Tắc Happy Hour Lên Lịch Đặt Spa
            </button>
          </form>

          <section className="space-y-3 rounded-chubby border border-cream-border bg-white p-6 shadow-warm">
            <h2 className="text-lg font-extrabold text-cocoa">
              📚 Các Gói Sổ Tắm Trả Trước Đang Mở Bán
            </h2>
            {FALLBACK_COMBO_PACKAGES.map((pkg) => (
              <div key={pkg.id} className="rounded-2xl bg-lavender-soft/60 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-extrabold text-cocoa">{pkg.name}</p>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-peach-hover">
                    {pkg.priceVnd.toLocaleString('vi-VN')}đ
                  </span>
                </div>
                <p className="mt-1 text-xs text-cocoa-latte">
                  Mua {pkg.paidSessions} tặng {pkg.bonusSessions} ({pkg.totalSessions} dấu chân) •
                  Hạn {pkg.validityDays} ngày
                </p>
              </div>
            ))}
          </section>
        </div>

        {/* KHỐI 3: HẠNG THÀNH VIÊN, HUY HIỆU DŨNG SĨ & VOUCHER ĐỔI XU */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="space-y-3 rounded-chubby border border-cream-border bg-white p-6 shadow-warm">
            <h2 className="text-lg font-extrabold text-cocoa">
              👑 4 Hạng Thành Viên &amp; Huy Hiệu Khung Avatar Dũng Sĩ
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {MEMBERSHIP_TIERS_CATALOG.map((t) => (
                <div key={t.tier} className="rounded-2xl bg-cream p-3 text-xs">
                  <p className="font-extrabold text-cocoa">
                    {t.badgeEmoji} {t.titleVi}
                  </p>
                  <p className="text-[11px] text-cocoa-latte">Từ {t.minCoinsThreshold} Paw Coins</p>
                </div>
              ))}
            </div>
            <div className="pt-2 space-y-2">
              {DEFAULT_AVATAR_BADGES.map((b) => (
                <div
                  key={b.code}
                  className="flex items-center justify-between rounded-xl border border-cream-border bg-cream-apricot px-3.5 py-2 text-xs"
                >
                  <span className="font-extrabold text-cocoa">
                    {b.emoji} {b.nameVi}
                  </span>
                  <span className="text-[11px] text-cocoa-latte">{b.unlockRuleVi}</span>
                </div>
              ))}
            </div>
          </section>

          <form
            onSubmit={handleAddVoucher}
            className="space-y-3.5 rounded-chubby border border-cream-border bg-white p-6 shadow-warm"
          >
            <h2 className="text-lg font-extrabold text-cocoa">
              🎁 Quầy Voucher Đổi Bằng Xu Xương Thưởng (Paw Coins)
            </h2>
            <div className="space-y-2">
              {vouchers.map((v) => (
                <div
                  key={v.code}
                  className="flex items-center justify-between rounded-2xl bg-cream px-3.5 py-2.5 text-xs"
                >
                  <span>
                    <strong className="font-mono text-peach-hover">{v.code}</strong> • {v.title}
                  </span>
                  <span className="rounded-full bg-biscuit-soft px-2.5 py-0.5 font-extrabold text-cocoa">
                    🦴 {v.coinCost} Xu
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2">
              <input
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                placeholder="Mã Voucher"
                className="rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-bold text-cocoa"
                required
              />
              <input
                value={voucherTitle}
                onChange={(e) => setVoucherTitle(e.target.value)}
                placeholder="Tên ưu đãi..."
                className="rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs text-cocoa"
                required
              />
              <input
                type="number"
                value={voucherCoins}
                onChange={(e) => setVoucherCoins(Number(e.target.value))}
                placeholder="Số xu đổi"
                className="rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-bold text-cocoa"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-mint py-2.5 text-xs font-extrabold text-white hover:bg-mint-dark"
            >
              + Mở Voucher Mới Trên App Khách Hàng
            </button>
          </form>
        </div>
      </main>
    </AdminPortalNav>
  );
}
