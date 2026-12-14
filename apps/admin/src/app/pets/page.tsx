'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { PetCardDto, PetSpecies } from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';
import { addInternalSafetyNoteApi, fetchStaffPets } from '@/lib/api-client';

export default function StaffPetProfilesPage() {
  const [pets, setPets] = useState<PetCardDto[]>([]);
  const [selectedPet, setSelectedPet] = useState<PetCardDto | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [warningTag, setWarningTag] = useState('');
  const [noteContent, setNoteContent] = useState('');

  useEffect(() => {
    void loadPets('');
    const onLive = () => void loadPets(search);
    window.addEventListener('pawfect:live-update', onLive);
    window.addEventListener('pawfect:branch-filter-changed', onLive);
    return () => {
      window.removeEventListener('pawfect:live-update', onLive);
      window.removeEventListener('pawfect:branch-filter-changed', onLive);
    };
  }, []);

  async function loadPets(query: string) {
    setLoading(true);
    const data = await fetchStaffPets(query);
    setPets(data);
    setSelectedPet((prev) => data.find((p) => p.id === prev?.id) || data[0] || null);
    setLoading(false);
  }

  async function handleAddSafetyNote(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPet || !warningTag.trim() || !noteContent.trim()) return;

    const created = await addInternalSafetyNoteApi(selectedPet.id, warningTag, noteContent);
    const updatedPet: PetCardDto = {
      ...selectedPet,
      internalNotes: [created, ...(selectedPet.internalNotes || [])],
    };

    setSelectedPet(updatedPet);
    setPets((prev) => prev.map((p) => (p.id === updatedPet.id ? updatedPet : p)));
    setWarningTag('');
    setNoteContent('');
  }

  const maxWeight =
    selectedPet && selectedPet.weightLogs.length > 0
      ? Math.max(...selectedPet.weightLogs.map((w) => w.weightKg), 1)
      : 5;

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-cocoa md:text-3xl">
              🪪 Hồ Sơ Thú Cưng (Pet ID), Gia Đình & Ghi Chú An Toàn Nội Bộ
            </h1>
            <p className="mt-1 text-sm text-cocoa-latte">
              Tra cứu nhanh theo tên bé, SĐT chủ nuôi hoặc mã Vòng cổ QR trước khi nhận bé vào phòng
              Spa / Phòng khám.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadPets(search);
            }}
            className="flex items-center gap-2"
          >
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm Mochi, Bơ, 0912345678..."
              className="w-64 rounded-full border border-cream-border bg-white px-4 py-2.5 text-xs font-semibold text-cocoa outline-none focus:border-peach"
            />
            <button
              type="submit"
              className="rounded-full bg-peach px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-peach-hover"
            >
              🔍 Tìm
            </button>
          </form>
        </div>

        {loading ? (
          <div className="mt-12 flex justify-center">
            <PawWalkLoader label="Đang mở sổ căn cước các bé thú cưng..." />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Cột trái: Danh sách thú cưng */}
            <div className="space-y-3 lg:col-span-4">
              {pets.map((pet) => {
                const active = selectedPet?.id === pet.id;
                return (
                  <motion.button
                    key={pet.id}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedPet(pet)}
                    className={`w-full rounded-chubby border p-4 text-left transition-all ${
                      active
                        ? 'border-peach bg-white shadow-warm'
                        : 'border-cream-border bg-white/70 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-peach-soft text-2xl">
                        {pet.species === PetSpecies.CAT ? '🐱' : '🐶'}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="text-base font-extrabold text-cocoa">{pet.name}</p>
                          <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-bold text-cocoa">
                            {pet.weightKg} kg
                          </span>
                        </div>
                        <p className="text-xs text-cocoa-latte">{pet.breed}</p>
                        <p className="mt-1 text-[11px] font-semibold text-cocoa-latte">
                          Chủ: {pet.ownerName}
                        </p>
                      </div>
                    </div>

                    {pet.allergies.length > 0 && (
                      <div className="mt-2.5 rounded-xl bg-berry-soft px-2.5 py-1 text-[11px] font-extrabold text-berry">
                        ⚠️ Dị ứng: {pet.allergies.map((a) => a.allergenName).join(', ')}
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>

            {/* Cột phải: Chi tiết Pet ID + Biểu đồ cân nặng + Ghi chú nội bộ + In Vòng cổ QR */}
            {selectedPet && (
              <div className="space-y-6 lg:col-span-8">
                {/* Thẻ Căn cước Pet ID */}
                <section className="rounded-chubby border border-cream-border bg-white p-6 shadow-warm">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-cream-apricot text-4xl shadow-sm">
                        {selectedPet.species === PetSpecies.CAT ? '🐱🛡️' : '🐶🎀'}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-2xl font-extrabold text-cocoa">{selectedPet.name}</h2>
                          {selectedPet.unlockedBadges.map((b) => (
                            <span
                              key={b.code}
                              className="rounded-full bg-lavender-soft px-3 py-0.5 text-xs font-extrabold text-cocoa"
                            >
                              {b.iconEmoji} {b.name}
                            </span>
                          ))}
                        </div>
                        <p className="mt-0.5 text-sm font-semibold text-cocoa-latte">
                          {selectedPet.breed} • {selectedPet.weightKg} kg •{' '}
                          {selectedPet.isNeutered ? 'Đã triệt sản' : 'Chưa triệt sản'}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {selectedPet.personalityTags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-bold text-cocoa"
                            >
                              ✨ {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Hộp Mã Vòng cổ QR Chống Thất Lạc */}
                    <div className="rounded-2xl border border-dashed border-peach bg-peach-soft/50 p-3.5 text-right">
                      <p className="text-[11px] font-bold text-cocoa-latte">Mã Vòng Cổ QR</p>
                      <p className="font-mono text-sm font-extrabold text-cocoa">
                        {selectedPet.qrTagCode}
                      </p>
                      <Link
                        href={`/pet-tag/${selectedPet.qrTagCode}`}
                        className="mt-2 inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-extrabold text-white hover:bg-peach-hover"
                      >
                        🏷️ Xem trang Quét QR & In thẻ
                      </Link>
                    </div>
                  </div>

                  {/* Gia đình "Ba Mẹ Cùng Chăm" & Dị ứng */}
                  <div className="mt-6 grid gap-4 md:grid-cols-2">
                    <div className="rounded-2xl bg-cream p-4">
                      <p className="text-xs font-extrabold text-cocoa">
                        👨‍👩‍👧 Gia Đình &quot;Ba Mẹ Cùng Chăm&quot;
                      </p>
                      <p className="mt-1.5 text-xs font-semibold text-cocoa">
                        • Chủ chính: {selectedPet.ownerName} ({selectedPet.ownerPhone})
                      </p>
                      {selectedPet.coOwners.map((co) => (
                        <p key={co.id} className="mt-1 text-xs text-cocoa-latte">
                          • {co.relationLabel}: {co.memberName || 'Đang chờ nhận lời mời'} (
                          {co.memberPhone || co.inviteCode})
                        </p>
                      ))}
                    </div>

                    <div className="rounded-2xl bg-berry-soft/60 p-4">
                      <p className="text-xs font-extrabold text-berry">
                        🚨 Cảnh Báo Dị Ứng Thức Ăn / Thuốc
                      </p>
                      {selectedPet.allergies.length === 0 ? (
                        <p className="mt-1.5 text-xs text-cocoa-latte">
                          Chưa ghi nhận dị ứng nào cho bé.
                        </p>
                      ) : (
                        selectedPet.allergies.map((al) => (
                          <div key={al.id} className="mt-1.5 text-xs text-cocoa">
                            <strong className="text-berry">
                              {al.allergenName} ({al.severity}):
                            </strong>{' '}
                            {al.reactionNote}
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Biểu đồ Tăng trưởng Cân nặng */}
                  <div className="mt-6 rounded-2xl border border-cream-border bg-cream/60 p-4">
                    <p className="text-xs font-extrabold text-cocoa">
                      📈 Biểu Đồ Tăng Trưởng Cân Nặng Của {selectedPet.name}
                    </p>
                    <div className="mt-4 flex items-end gap-4 pt-2">
                      {selectedPet.weightLogs.map((log) => {
                        const heightPct = Math.max(25, Math.round((log.weightKg / maxWeight) * 90));
                        return (
                          <div key={log.id} className="flex flex-1 flex-col items-center">
                            <span className="text-xs font-extrabold text-cocoa">
                              {log.weightKg}kg
                            </span>
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: heightPct }}
                              transition={{ type: 'spring', stiffness: 200, damping: 16 }}
                              className="mt-1.5 w-full max-w-[54px] rounded-t-2xl bg-mint"
                            />
                            <span className="mt-1.5 text-[11px] font-semibold text-cocoa-latte">
                              {new Date(log.recordedAt).toLocaleDateString('vi-VN')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* KHU VỰC BẢO MẬT NỘI BỘ: CHỈ NHÂN VIÊN / BÁC SĨ THẤY (ẨN HOÀN TOÀN VỚI KHÁCH HÀNG) */}
                <section className="rounded-chubby border-2 border-biscuit bg-biscuit-soft/50 p-6 shadow-warm">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="rounded-full bg-biscuit px-3 py-0.5 text-[11px] font-extrabold text-cocoa">
                        🔒 CHỈ HIỂN THỊ CHO NHÂN SỰ (ẨN VỚI KHÁCH HÀNG)
                      </span>
                      <h3 className="mt-2 text-lg font-extrabold text-cocoa">
                        🛡️ Ghi Chú An Toàn Nội Bộ Bảo Vệ Thợ Spa & Bác Sĩ
                      </h3>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {(selectedPet.internalNotes || []).map((note) => (
                      <div
                        key={note.id}
                        className="rounded-2xl border border-cream-border bg-white p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded-full bg-peach-soft px-3 py-0.5 text-xs font-extrabold text-peach-hover">
                            ⚠️ {note.warningTag}
                          </span>
                          <span className="text-[11px] text-cocoa-latte">
                            Ghi bởi: {note.authorName}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-cocoa">{note.content}</p>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleAddSafetyNote} className="mt-4 grid gap-3 md:grid-cols-3">
                    <input
                      value={warningTag}
                      onChange={(e) => setWarningTag(e.target.value)}
                      placeholder="Nhãn lưu ý (VD: Đeo loa khi cắt móng)"
                      className="rounded-2xl border border-cream-border bg-white px-3.5 py-2.5 text-xs font-bold text-cocoa outline-none focus:border-peach"
                      required
                    />
                    <input
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder="Hướng dẫn xử lý tinh tế cho đồng nghiệp..."
                      className="rounded-2xl border border-cream-border bg-white px-3.5 py-2.5 text-xs text-cocoa outline-none focus:border-peach"
                      required
                    />
                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.95 }}
                      className="rounded-full bg-cocoa py-2.5 text-xs font-extrabold text-white hover:opacity-90"
                    >
                      + Gắn Lưu Ý Nội Bộ Toàn Chuỗi
                    </motion.button>
                  </form>
                </section>
              </div>
            )}
          </div>
        )}
      </main>
    </AdminPortalNav>
  );
}
