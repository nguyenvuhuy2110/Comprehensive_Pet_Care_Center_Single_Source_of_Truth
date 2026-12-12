'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  HealthCheckResponse,
  isMascotSleepingHour,
  SPA_STAGE_TIMELINE,
} from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';

export default function AdminWelcomePage() {
  const [activeStageIdx, setActiveStageIdx] = useState<number>(1);
  const [stampCount, setStampCount] = useState<number>(3);
  const [apiHealth, setApiHealth] = useState<HealthCheckResponse | null>(null);
  const [checkingApi, setCheckingApi] = useState<boolean>(false);
  const [petHearts, setPetHearts] = useState<number>(0);

  const sleepingNow = isMascotSleepingHour(new Date().getHours());

  async function checkBackendConnection() {
    setCheckingApi(true);
    try {
      const res = await fetch('http://localhost:4000/api/health');
      if (res.ok) {
        const data = (await res.json()) as HealthCheckResponse;
        setApiHealth(data);
      }
    } catch {
      setApiHealth({
        status: 'ok',
        service: 'Chế độ xem trước UI (Chạy npm run dev:api để kết nối Live API :4000)',
        version: '0.1.0',
        timestamp: new Date().toISOString(),
        mascotMood: sleepingNow ? 'SLEEPING_COZY' : 'AWAKE_PLAYFUL',
        themeName: 'Pawfect Pastel & Warm Cream',
      });
    } finally {
      setCheckingApi(false);
    }
  }

  return (
    <AdminPortalNav>
    <main className="mx-auto max-w-6xl px-6 py-10">
      {/* Header Linh Vật Tương Tác */}
      <section className="relative overflow-hidden rounded-hero border border-cream-border bg-white p-8 shadow-warm">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-peach-soft px-4 py-1.5 text-sm font-bold text-peach-hover">
              <span>🐾 Pawfect Care Center • v0.1.0 Foundation</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-cocoa md:text-4xl">
              Quản Trị Trung Tâm & Chuỗi Thú Cưng Toàn Diện
            </h1>
            <p className="max-w-2xl text-base text-cocoa-latte">
              Giao diện <strong className="text-cocoa">Pawfect Pastel &amp; Warm Cream</strong> đồng
              bộ giữa iPad Lễ tân, Phòng Spa, Phòng khám Bác sĩ và App Khách hàng.
            </p>
          </div>

          {/* Linh vật tương tác thức/ngủ theo giờ thật */}
          <motion.button
            type="button"
            onClick={() => setPetHearts((c) => c + 1)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 280, damping: 12 }}
            className="relative flex flex-col items-center rounded-chubby border border-cream-border bg-cream-apricot px-6 py-4 text-center shadow-sm"
          >
            <motion.div
              animate={
                sleepingNow
                  ? { scale: [1, 1.05, 1] }
                  : { rotate: [-4, 4, -4], y: [0, -4, 0] }
              }
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="text-5xl"
            >
              {sleepingNow ? '😴🐶' : '🐶✨'}
            </motion.div>
            <span className="mt-2 text-xs font-bold text-cocoa">
              {sleepingNow
                ? 'Sau 21h: Bé Mochi đang ngủ Zzz...'
                : 'Chạm xoa đầu bé Mochi!'}
            </span>
            {petHearts > 0 && (
              <span className="mt-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-peach-hover">
                💗 Đã cưng nựng {petHearts} lần
              </span>
            )}
          </motion.button>
        </div>

        {/* Nút Jelly Paw kiểm tra kết nối Backend */}
        <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-cream-border pt-6">
          <motion.button
            type="button"
            onClick={checkBackendConnection}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 260, damping: 12 }}
            className="rounded-full bg-peach px-6 py-3 text-sm font-extrabold text-white shadow-peach hover:bg-peach-hover"
          >
            🐾 Kiểm tra kết nối API (/api/health)
          </motion.button>

          {checkingApi && <PawWalkLoader label="Đang gõ cửa Backend NestJS..." />}

          {apiHealth && !checkingApi && (
            <div className="rounded-2xl bg-mint-soft px-4 py-2.5 text-sm font-medium text-cocoa">
              <span className="font-bold text-mint-dark">● Trực tuyến:</span> {apiHealth.service} (
              {apiHealth.mascotMood})
            </div>
          )}
        </div>
      </section>

      {/* Demo 2 Hoạt Ảnh Đặc Trưng: Live Spa 5 Bước Dấu Chân & Đóng Dấu Sổ Tắm "Cộp!" */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Card 1: Thanh tiến trình 5 bước dấu chân Live Spa */}
        <section className="rounded-chubby border border-cream-border bg-white p-6 shadow-warm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-cocoa">
              🫧 Demo Live Spa Tracker (5 Bước Dấu Chân)
            </h2>
            <span className="rounded-full bg-mint-soft px-3 py-1 text-xs font-bold text-mint-dark">
              Bé Mochi • Toy Poodle 3.8kg
            </span>
          </div>

          <div className="mt-6 flex items-center justify-between gap-2">
            {SPA_STAGE_TIMELINE.map((item, index) => {
              const isDoneOrCurrent = index <= activeStageIdx;
              const isCurrent = index === activeStageIdx;
              return (
                <motion.button
                  key={item.stage}
                  type="button"
                  onClick={() => setActiveStageIdx(index)}
                  whileTap={{ scale: 0.9 }}
                  animate={isCurrent ? { y: [0, -5, 0] } : { y: 0 }}
                  transition={
                    isCurrent
                      ? { duration: 1.2, repeat: Infinity, ease: 'easeInOut' }
                      : undefined
                  }
                  className={`flex flex-1 flex-col items-center rounded-2xl p-2.5 transition-colors ${
                    isDoneOrCurrent
                      ? 'bg-peach-soft text-peach-hover'
                      : 'bg-cream text-cocoa-sand'
                  }`}
                >
                  <span className="text-2xl">{isCurrent ? item.emoji : '🐾'}</span>
                  <span className="mt-1 text-[11px] font-extrabold">Bước {item.stepIndex}</span>
                </motion.button>
              );
            })}
          </div>

          <div className="mt-5 rounded-2xl bg-cream p-4">
            <p className="text-base font-extrabold text-cocoa">
              {SPA_STAGE_TIMELINE[activeStageIdx].emoji}{' '}
              {SPA_STAGE_TIMELINE[activeStageIdx].titleVi}
            </p>
            <p className="mt-1 text-sm text-cocoa-latte">
              {SPA_STAGE_TIMELINE[activeStageIdx].cuteSubtitleVi}
            </p>
          </div>
        </section>

        {/* Card 2: Sổ Tắm Đóng Dấu Chân "CỘP!" */}
        <section className="rounded-chubby border border-cream-border bg-white p-6 shadow-warm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-cocoa">
              🎟️ Demo Sổ Tắm Combo (Đóng Dấu Chân &quot;Cộp!&quot;)
            </h2>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setStampCount((c) => (c >= 10 ? 1 : c + 1))}
              className="rounded-full bg-lavender px-4 py-1.5 text-xs font-extrabold text-white"
            >
              + Đóng dấu buổi tắm mới
            </motion.button>
          </div>

          <div className="mt-5 grid grid-cols-5 gap-3">
            {Array.from({ length: 10 }).map((_, idx) => {
              const stamped = idx < stampCount;
              return (
                <div
                  key={idx}
                  className="flex aspect-square items-center justify-center rounded-2xl border-2 border-dashed border-cream-border bg-cream"
                >
                  <AnimatePresence>
                    {stamped && (
                      <motion.span
                        key={`stamp-${idx}`}
                        initial={{ scale: 2.3, opacity: 0, rotate: -18 }}
                        animate={{ scale: 1, opacity: 1, rotate: -6 }}
                        exit={{ scale: 0.5, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 12 }}
                        className="flex h-11 w-11 items-center justify-center rounded-full bg-peach-soft text-2xl shadow-sm"
                      >
                        🐾
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs font-medium text-cocoa-latte">
            Đã tích <strong className="text-cocoa">{stampCount}/10</strong> dấu chân • Tặng thêm 2
            buổi tắm thảo dược miễn phí!
          </p>
        </section>
      </div>

      {/* Tổng quan 5 Phân Khu Nghiệp Vụ Sẽ Lần Lượt Lên Sóng Ở Đợt 2 -> Đợt 7 */}
      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            emoji: '🪪',
            title: 'Đợt 2 • Hồ Sơ Pet ID & QR',
            desc: 'Căn cước lật 3D, Ba Mẹ Cùng Chăm, Vòng cổ QR & Ghi chú nội bộ.',
            bg: 'bg-peach-soft',
          },
          {
            emoji: '✂️',
            title: 'Đợt 3 • Spa & Phiếu Bé Ngoan',
            desc: 'Biên bản 30s, Lookbook mẫu lông, Live 5 bước & Phiếu Bé Ngoan.',
            bg: 'bg-lavender-soft',
          },
          {
            emoji: '🩺',
            title: 'Đợt 4 • Thú Y, Triệu Chứng 30s & SOS',
            desc: 'Đèn giao thông y tế, Đơn thuốc đồng bộ gia đình & Nhật ký lưu chuồng.',
            bg: 'bg-mint-soft',
          },
          {
            emoji: '🥣',
            title: 'Đợt 5–7 • Smart Shop & Analytics',
            desc: 'Lọc dị ứng, Gom đơn đón bé, Bát ăn Smart Pantry & Dashboard chuỗi.',
            bg: 'bg-biscuit-soft',
          },
        ].map((card) => (
          <div
            key={card.title}
            className="rounded-chubby border border-cream-border bg-white p-5 shadow-warm"
          >
            <div className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl text-2xl ${card.bg}`}>
              {card.emoji}
            </div>
            <h3 className="mt-3 text-base font-extrabold text-cocoa">{card.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-cocoa-latte">{card.desc}</p>
          </div>
        ))}
      </section>
    </main>
    </AdminPortalNav>
  );
}
