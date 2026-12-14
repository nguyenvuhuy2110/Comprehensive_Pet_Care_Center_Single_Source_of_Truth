'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { EyeOff, HeartHandshake, Scissors, ShieldCheck } from 'lucide-react';
import { AuthUserProfileDto, LiveCenterSnapshotDto, PetCardDto } from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { fetchStaffPets, getStoredAdminUser } from '@/lib/api-client';
import { fetchLiveAdminSnapshot } from '@/lib/live-admin-sync';

export default function GroomerIpadWorkspacePage() {
  const [user, setUser] = useState<AuthUserProfileDto | null>(null);
  const [assignedPets, setAssignedPets] = useState<PetCardDto[]>([]);
  const [liveSnap, setLiveSnap] = useState<LiveCenterSnapshotDto | null>(null);

  useEffect(() => {
    setUser(getStoredAdminUser());
    const loadGroomer = () => {
      void fetchStaffPets().then((list) => setAssignedPets(list));
      void fetchLiveAdminSnapshot().then((s) => s && setLiveSnap(s));
    };
    loadGroomer();
    window.addEventListener('pawfect:live-update', loadGroomer);
    return () => window.removeEventListener('pawfect:live-update', loadGroomer);
  }, []);

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        {/* Banner iPad Phòng Tắm + Cam Kết Bảo Mật Danh Bạ Khách Hàng */}
        <section className="rounded-hero border border-cream-border bg-white p-7 shadow-warm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lavender-soft px-3.5 py-1 text-xs font-extrabold text-cocoa">
              <Scissors className="h-3.5 w-3.5" />
              Chế Độ iPad Phòng Tắm &amp; Cắt Tỉa Grooming
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-3 py-1 text-xs font-extrabold text-mint-dark">
              <EyeOff className="h-3.5 w-3.5" />
              Đã bật chế độ che SĐT khách hàng (0912***678)
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold text-cocoa">
            Ca trực Spa của {user?.fullName || 'Chuyên viên Grooming'}
          </h1>
          <p className="mt-1 text-sm text-cocoa-latte">
            Tập trung 100% vào an toàn da lông, công thức lưỡi tông-đơ riêng của từng bé và cập nhật
            tiến trình 5 bước thời gian thực cho Ba Mẹ bé yên tâm theo dõi.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              href="/spa-board"
              className="inline-flex items-center gap-2 rounded-full bg-peach px-6 py-3 text-sm font-extrabold text-white shadow-peach hover:bg-peach-hover"
            >
              <Scissors className="h-4 w-4" />
              Mở Bảng Kanban Tắm &amp; Cắt Tỉa 5 Bước ({liveSnap?.spaAppointments.length ?? 0} ca) →
            </Link>
            <Link
              href="/pets"
              className="inline-flex items-center gap-2 rounded-full border border-cream-border bg-cream px-5 py-3 text-sm font-extrabold text-cocoa hover:bg-cream-apricot"
            >
              <HeartHandshake className="h-4 w-4" />
              Xem Ghi Chú An Toàn Nội Bộ Các Bé
            </Link>
          </div>
        </section>

        {/* Tóm tắt nhanh các bé trong ca & Cảnh báo an toàn nội bộ (SĐT khách đã được che!) */}
        <section className="rounded-chubby border border-cream-border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-cocoa">
              Lưu Ý An Toàn Nội Bộ Trước Khi Cho Bé Vào Bồn Tắm
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-cocoa-latte">
              <ShieldCheck className="h-4 w-4 text-mint-dark" />
              Ẩn với khách hàng • Chỉ nội bộ nhân sự thấy
            </span>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {assignedPets.map((pet) => (
              <div
                key={pet.id}
                className="rounded-2xl border border-cream-border bg-cream p-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-base font-extrabold text-cocoa">
                      Bé {pet.name} ({pet.breed} • {pet.weightKg} kg)
                    </p>
                    <p className="text-xs font-semibold text-cocoa-latte">
                      Chủ nuôi: {pet.ownerName} • SĐT bảo mật:{' '}
                      <span className="font-mono font-bold text-cocoa">{pet.ownerPhone}</span>
                    </p>
                  </div>
                </div>

                {pet.preferredStyleSummary && (
                  <p className="mt-2.5 rounded-xl bg-lavender-soft px-3 py-2 text-xs font-bold text-cocoa">
                    Công thức lông đã lưu: {pet.preferredStyleSummary}
                  </p>
                )}

                {pet.internalNotes && pet.internalNotes.length > 0 && (
                  <div className="mt-2.5 rounded-xl border border-peach/40 bg-peach-soft/60 px-3 py-2 text-xs text-cocoa">
                    <p className="font-extrabold text-peach-hover">
                      Cảnh báo an toàn: {pet.internalNotes[0].warningTag}
                    </p>
                    <p className="mt-0.5 text-cocoa-latte">{pet.internalNotes[0].content}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
    </AdminPortalNav>
  );
}
