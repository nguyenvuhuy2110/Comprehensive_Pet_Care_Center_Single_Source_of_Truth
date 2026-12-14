'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BranchSummaryDto, UserRole } from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';
import {
  createBranchApi,
  FALLBACK_STAFF,
  fetchBranches,
  getStoredAdminUser,
} from '@/lib/api-client';

export default function BranchesAndStaffPage() {
  const [branches, setBranches] = useState<BranchSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [code, setCode] = useState('PAW-PMH');
  const [name, setName] = useState('Pawfect Care Phú Mỹ Hưng — Quận 7');
  const [phone, setPhone] = useState('0901234999');
  const [address, setAddress] = useState('88 Nguyễn Đức Cảnh, Phú Mỹ Hưng, Quận 7');
  const [maxBathTubs, setMaxBathTubs] = useState(5);
  const [maxGroomingTables, setMaxGroomingTables] = useState(5);

  const currentUser = typeof window !== 'undefined' ? getStoredAdminUser() : null;
  const isAdmin = !currentUser || currentUser.role === UserRole.ADMIN;

  useEffect(() => {
    const loadBranches = () => {
      void fetchBranches().then((list) => {
        setBranches(list);
        setLoading(false);
      });
    };
    loadBranches();
    window.addEventListener('pawfect:live-update', loadBranches);
    return () => window.removeEventListener('pawfect:live-update', loadBranches);
  }, []);

  async function handleCreateBranch(e: React.FormEvent) {
    e.preventDefault();
    const created = await createBranchApi({
      code,
      name,
      phone,
      email: null,
      address,
      city: 'TP. Hồ Chí Minh',
      openTime: '08:30',
      closeTime: '20:30',
      maxBathTubs,
      maxGroomingTables,
      maxVetRooms: 2,
      maxHotelCages: 16,
      isActive: true,
    });
    setBranches((prev) => [...prev, created]);
    setShowCreateForm(false);
  }

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-cocoa md:text-3xl">
              🏥 Quản Lý Đa Chi Nhánh & Đội Ngũ Nhân Sự
            </h1>
            <p className="mt-1 text-sm text-cocoa-latte">
              Cấu hình số bồn tắm, bàn cắt tỉa, phòng khám và giờ hoạt động để khóa slot đặt lịch
              chuẩn xác ở Đợt 3.
            </p>
          </div>

          {isAdmin && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setShowCreateForm((v) => !v)}
              className="rounded-full bg-peach px-5 py-2.5 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
            >
              {showCreateForm ? 'Đóng biểu mẫu' : '+ Mở thêm Chi nhánh mới'}
            </motion.button>
          )}
        </div>

        {showCreateForm && (
          <form
            onSubmit={handleCreateBranch}
            className="mt-6 grid gap-4 rounded-chubby border border-cream-border bg-white p-6 shadow-warm md:grid-cols-3"
          >
            <div>
              <label className="mb-1 block text-xs font-bold text-cocoa">Mã chi nhánh</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-2xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm font-bold text-cocoa"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-bold text-cocoa">Tên cơ sở</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-2xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm font-bold text-cocoa"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-cocoa">Hotline cơ sở</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-2xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm text-cocoa"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-bold text-cocoa">Địa chỉ</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-2xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm text-cocoa"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-cocoa">Số bồn tắm tối đa</label>
              <input
                type="number"
                min={1}
                value={maxBathTubs}
                onChange={(e) => setMaxBathTubs(Number(e.target.value))}
                className="w-full rounded-2xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm font-bold text-cocoa"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-cocoa">Số bàn cắt Grooming</label>
              <input
                type="number"
                min={1}
                value={maxGroomingTables}
                onChange={(e) => setMaxGroomingTables(Number(e.target.value))}
                className="w-full rounded-2xl border border-cream-border bg-cream px-3.5 py-2.5 text-sm font-bold text-cocoa"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full rounded-full bg-mint py-2.5 text-xs font-extrabold text-white hover:bg-mint-dark"
              >
                🐾 Lưu Chi Nhánh Mới
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="mt-10 flex justify-center">
            <PawWalkLoader label="Đang tải danh sách chi nhánh chuỗi..." />
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {branches.map((branch) => (
              <div
                key={branch.id}
                className="rounded-chubby border border-cream-border bg-white p-6 shadow-warm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="rounded-full bg-peach-soft px-3 py-1 text-xs font-extrabold text-peach-hover">
                      {branch.code}
                    </span>
                    <h2 className="mt-2 text-lg font-extrabold text-cocoa">{branch.name}</h2>
                    <p className="mt-1 text-xs text-cocoa-latte">📍 {branch.address}</p>
                    <p className="mt-1 text-xs font-semibold text-cocoa">
                      ☎️ {branch.phone} • ⏰ {branch.openTime} – {branch.closeTime}
                    </p>
                  </div>
                  <span className="rounded-full bg-mint-soft px-3 py-1 text-xs font-extrabold text-mint-dark">
                    Đang mở cửa
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-4 gap-2.5 rounded-2xl bg-cream p-3 text-center">
                  <div>
                    <p className="text-lg font-extrabold text-cocoa">🛁 {branch.maxBathTubs}</p>
                    <p className="text-[11px] text-cocoa-latte">Bồn tắm</p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold text-cocoa">
                      ✂️ {branch.maxGroomingTables}
                    </p>
                    <p className="text-[11px] text-cocoa-latte">Bàn cắt</p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold text-cocoa">🩺 {branch.maxVetRooms}</p>
                    <p className="text-[11px] text-cocoa-latte">Phòng khám</p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold text-cocoa">🏡 {branch.maxHotelCages}</p>
                    <p className="text-[11px] text-cocoa-latte">Chuồng VIP</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bảng Đội Ngũ Nhân Sự */}
        <section className="mt-10 rounded-chubby border border-cream-border bg-white p-6 shadow-warm">
          <h2 className="text-xl font-extrabold text-cocoa">
            👩‍⚕️ Đội Ngũ Bác Sĩ, Master Groomer & Lễ Tân
          </h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {FALLBACK_STAFF.map((staff) => (
              <div
                key={staff.id}
                className="flex items-center justify-between rounded-2xl border border-cream-border bg-cream p-4"
              >
                <div>
                  <p className="text-sm font-extrabold text-cocoa">{staff.fullName}</p>
                  <p className="text-xs text-cocoa-latte">{staff.title}</p>
                  <p className="mt-1 text-[11px] font-semibold text-mint-dark">
                    📍 {staff.branchName} • SĐT: {staff.phone}
                  </p>
                </div>
                <div className="rounded-2xl bg-biscuit-soft px-3 py-1.5 text-center">
                  <p className="text-xs font-extrabold text-cocoa">⭐ {staff.ratingAvg}</p>
                  <p className="text-[10px] font-bold text-cocoa-latte">{staff.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </AdminPortalNav>
  );
}
