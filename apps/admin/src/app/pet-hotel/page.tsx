'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BoardingSessionCardDto, PetSpecies } from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { fetchHotelSessions, postHotelDiaryApi } from '@/lib/vet-admin-client';
import { getAdminBranchFilter } from '@/lib/live-admin-sync';

const TOTAL_VIP_CAGES = Array.from({ length: 8 }).map((_, i) => `VIP-0${i + 1}`);

export default function PetHotelManagerPage() {
  const [sessions, setSessions] = useState<BoardingSessionCardDto[]>([]);
  const [selectedSession, setSelectedSession] = useState<BoardingSessionCardDto | null>(null);

  const [appetite, setAppetite] = useState('Ăn hết sạch suất hạt & pate cực ngon miệng');
  const [potty, setPotty] = useState('Đi vệ sinh đúng khay, khuôn đẹp bình thường');
  const [mood, setMood] = useState('Vui vẻ quấn người, chạy nhảy sân chơi rất ngoan');
  const [caption, setCaption] = useState(
    'Chiều nay con vừa được chải lông và chơi bóng vui lắm Ba Mẹ yên tâm công tác nhé!',
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadHotel = () => {
      void fetchHotelSessions().then((data) => {
        const bf = getAdminBranchFilter();
        const scoped = bf ? data.filter((s) => !s.branchName || s.branchName.includes(bf === 'br-q1' ? 'Quận 1' : bf === 'br-td' ? 'Thảo Điền' : 'Quận 7')) : data;
        setSessions(scoped);
        setSelectedSession((prev) => scoped.find((s) => s.appointmentId === prev?.appointmentId) || scoped[0] || null);
      });
    };
    loadHotel();
    window.addEventListener('pawfect:live-update', loadHotel);
    window.addEventListener('pawfect:branch-filter-changed', loadHotel);
    return () => {
      window.removeEventListener('pawfect:live-update', loadHotel);
      window.removeEventListener('pawfect:branch-filter-changed', loadHotel);
    };
  }, []);

  async function handlePostDiary(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSession) return;

    await postHotelDiaryApi(selectedSession.appointmentId, {
      mediaUrl: '/uploads/boarding-diary/daily-story-clip.mp4',
      appetiteStatus: appetite,
      pottyStatus: potty,
      moodStatus: mood,
      staffCaption: caption,
    });

    const newDiary = {
      id: `diary-${Date.now()}`,
      diaryDate: new Date().toISOString(),
      mediaUrl: '/uploads/boarding-diary/daily-story-clip.mp4',
      appetiteStatus: appetite,
      pottyStatus: potty,
      moodStatus: mood,
      staffCaption: caption,
    };

    const updated: BoardingSessionCardDto = {
      ...selectedSession,
      diaries: [newDiary, ...selectedSession.diaries],
    };
    setSelectedSession(updated);
    setSessions((prev) =>
      prev.map((s) => (s.appointmentId === updated.appointmentId ? updated : s)),
    );
    setToast(
      `🏡 Đã đăng Story Nhật ký hôm nay về điện thoại của gia đình bé ${selectedSession.petName}!`,
    );
  }

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div>
          <h1 className="text-2xl font-extrabold text-cocoa md:text-3xl">
            🏡 Quản Lý Khu Lưu Chuồng Pet Hotel & Nhật Ký Video Hàng Ngày
          </h1>
          <p className="mt-1 text-sm text-cocoa-latte">
            Sơ đồ phòng máy lạnh khử khuẩn UV, cập nhật Story ăn ngủ mỗi ngày và nhận yêu cầu thưởng
            súp CIAO từ xa của Ba Mẹ!
          </p>
        </div>

        {/* Sơ đồ 8 Phòng VIP */}
        <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TOTAL_VIP_CAGES.map((cageCode) => {
            const occupied = sessions.find((s) => s.cageCode === cageCode);
            const active = occupied && selectedSession?.cageCode === cageCode;

            return (
              <motion.button
                key={cageCode}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => occupied && setSelectedSession(occupied)}
                className={`rounded-chubby border p-4 text-left transition-all ${
                  occupied
                    ? active
                      ? 'border-peach bg-cream-apricot shadow-warm'
                      : 'border-peach/40 bg-white'
                    : 'border-cream-border bg-white/50 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs font-extrabold text-cocoa">
                    {cageCode}
                  </span>
                  <span
                    className={`text-xs font-extrabold ${
                      occupied ? 'text-peach-hover' : 'text-mint-dark'
                    }`}
                  >
                    {occupied ? '● Đang lưu trú' : '○ Phòng trống'}
                  </span>
                </div>

                {occupied ? (
                  <div className="mt-3">
                    <p className="text-base font-extrabold text-cocoa">
                      {occupied.petSpecies === PetSpecies.CAT ? '🐱' : '🐶'} Bé {occupied.petName}
                    </p>
                    <p className="text-xs text-cocoa-latte">{occupied.petBreed}</p>
                    {occupied.remoteTreatsSent.length > 0 && (
                      <span className="mt-2 inline-block rounded-xl bg-biscuit-soft px-2 py-0.5 text-[10px] font-extrabold text-cocoa">
                        🎁 Có yêu cầu thưởng súp!
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-cocoa-sand">Đã khử khuẩn UV — Sẵn sàng đón bé</p>
                )}
              </motion.button>
            );
          })}
        </section>

        {toast && (
          <div className="mt-5 rounded-2xl bg-mint-soft px-4 py-3 text-xs font-extrabold text-mint-dark">
            {toast}
          </div>
        )}

        {selectedSession && (
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {/* Form Đăng Nhật ký hàng ngày */}
            <form
              onSubmit={handlePostDiary}
              className="space-y-3.5 rounded-chubby border border-cream-border bg-white p-6 shadow-warm"
            >
              <h2 className="text-lg font-extrabold text-cocoa">
                📹 Đăng Story Nhật Ký Hôm Nay Cho Phòng {selectedSession.cageCode} (Bé{' '}
                {selectedSession.petName})
              </h2>

              <div>
                <label className="mb-1 block text-xs font-bold text-cocoa">🥣 Mức độ ăn uống</label>
                <input
                  value={appetite}
                  onChange={(e) => setAppetite(e.target.value)}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2 text-xs font-semibold text-cocoa"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-cocoa">🌱 Tình trạng vệ sinh</label>
                <input
                  value={potty}
                  onChange={(e) => setPotty(e.target.value)}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2 text-xs font-semibold text-cocoa"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-cocoa">💗 Tâm trạng & Vận động</label>
                <input
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  className="w-full rounded-xl border border-cream-border bg-cream px-3.5 py-2 text-xs font-semibold text-cocoa"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-cocoa">
                  💬 Lời nhắn gửi Ba Mẹ đang ở xa
                </label>
                <textarea
                  rows={2}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full rounded-xl border border-cream-border bg-cream p-3 text-xs text-cocoa"
                />
              </div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.95 }}
                className="w-full rounded-full bg-peach py-3 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
              >
                📲 Gửi Story Nhật Ký Lưu Chuồng Về Máy Khách
              </motion.button>
            </form>

            {/* Cột phải: Quà thưởng từ xa & Lịch sử Story đã đăng */}
            <div className="space-y-4">
              {selectedSession.remoteTreatsSent.length > 0 && (
                <section className="rounded-chubby border-2 border-biscuit bg-biscuit-soft/50 p-5 shadow-warm">
                  <h3 className="text-base font-extrabold text-cocoa">
                    🎁 Yêu Cầu Thưởng Đồ Ăn Tại Chuồng Từ Ba Mẹ Ở Xa
                  </h3>
                  {selectedSession.remoteTreatsSent.map((tr, i) => (
                    <div
                      key={i}
                      className="mt-2.5 flex items-center justify-between rounded-2xl bg-white p-3.5 text-xs"
                    >
                      <span className="font-extrabold text-cocoa">🥫 {tr.treatName}</span>
                      <span className="rounded-full bg-mint-soft px-3 py-1 font-extrabold text-mint-dark">
                        Đã thanh toán +{tr.priceVnd.toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                  ))}
                </section>
              )}

              <section className="rounded-chubby border border-cream-border bg-white p-6 shadow-warm">
                <h3 className="text-base font-extrabold text-cocoa">
                  📖 Dòng Thời Gian Nhật Ký Của Bé {selectedSession.petName}
                </h3>
                <div className="mt-3 space-y-3">
                  {selectedSession.diaries.map((d) => (
                    <div key={d.id} className="rounded-2xl bg-cream p-4 text-xs space-y-1.5">
                      <p className="font-extrabold text-peach-hover">
                        🎬 Clip 10s • {new Date(d.diaryDate).toLocaleString('vi-VN')}
                      </p>
                      <p>
                        <strong>🥣 Ăn uống:</strong> {d.appetiteStatus}
                      </p>
                      <p>
                        <strong>🌱 Vệ sinh:</strong> {d.pottyStatus}
                      </p>
                      <p>
                        <strong>💗 Tâm trạng:</strong> {d.moodStatus}
                      </p>
                      {d.staffCaption && (
                        <p className="italic text-cocoa-latte">&ldquo;{d.staffCaption}&rdquo;</p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}
      </main>
    </AdminPortalNav>
  );
}
