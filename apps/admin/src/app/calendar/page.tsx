'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  AppointmentStatus,
  PetSpecies,
  SpaAppointmentCardDto,
  SpaStage,
} from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';
import { FALLBACK_BRANCHES, FALLBACK_STAFF } from '@/lib/api-client';
import {
  advanceSpaStageApi,
  fetchAdminSpaAppointments,
  rescheduleSpaAppointmentApi,
} from '@/lib/spa-admin-client';

const QUICK_TIME_SLOTS = ['08:30', '09:30', '10:30', '13:30', '14:00', '15:30', '17:00'];

export default function ReceptionCalendarPage() {
  const [appointments, setAppointments] = useState<SpaAppointmentCardDto[]>([]);
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [groomerFilter, setGroomerFilter] = useState<string>('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const groomers = FALLBACK_STAFF.filter((s) => s.role === 'GROOMER');

  useEffect(() => {
    void loadSchedule(branchFilter);
  }, [branchFilter]);

  async function loadSchedule(branchId: string) {
    setLoading(true);
    const data = await fetchAdminSpaAppointments({ branchId: branchId || undefined });
    setAppointments(data);
    setLoading(false);
  }

  async function moveAppointmentToSlot(appt: SpaAppointmentCardDto, newHhMm: string) {
    const datePrefix = appt.scheduledAt.slice(0, 10);
    const newIso = new Date(`${datePrefix}T${newHhMm}:00`).toISOString();
    const newEndIso = new Date(
      new Date(newIso).getTime() + appt.estimatedDurationMin * 60_000,
    ).toISOString();

    await rescheduleSpaAppointmentApi(appt.id, newIso, appt.assignedStaffUserId);
    setAppointments((prev) =>
      prev.map((item) =>
        item.id === appt.id
          ? { ...item, scheduledAt: newIso, estimatedEndAt: newEndIso }
          : item,
      ),
    );
  }

  async function quickCheckInToSpa(appt: SpaAppointmentCardDto) {
    await advanceSpaStageApi(appt.id, SpaStage.CHECKED_IN, 'Lễ tân đã đón bé & bàn giao Phòng Spa');
    setAppointments((prev) =>
      prev.map((item) =>
        item.id === appt.id
          ? {
              ...item,
              status: AppointmentStatus.CHECKED_IN,
              currentSpaStage: SpaStage.CHECKED_IN,
            }
          : item,
      ),
    );
  }

  const visibleAppointments = appointments.filter((a) =>
    groomerFilter ? a.assignedStaffName?.includes(groomerFilter) : true,
  );

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-cocoa md:text-3xl">
              📅 Lịch Hẹn Lễ Tân (Kéo Thả Đổi Giờ & Điều Phối Bồn Tắm)
            </h1>
            <p className="mt-1 text-sm text-cocoa-latte">
              Tự động khóa thời lượng theo kích cỡ thú cưng (VD: Poodle 3.8kg = 135p • Alaska 32.5kg
              = 225p). Kéo thẻ lịch hẹn thả vào khung giờ bất kỳ để dời lịch tức thì!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="rounded-full border border-cream-border bg-white px-4 py-2 text-xs font-extrabold text-cocoa"
            >
              <option value="">🏥 Tất cả chi nhánh</option>
              {FALLBACK_BRANCHES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <select
              value={groomerFilter}
              onChange={(e) => setGroomerFilter(e.target.value)}
              className="rounded-full border border-cream-border bg-white px-4 py-2 text-xs font-extrabold text-cocoa"
            >
              <option value="">✂️ Tất cả Groomer</option>
              {groomers.map((g) => (
                <option key={g.id} value={g.fullName}>
                  {g.fullName}
                </option>
              ))}
            </select>

            <Link
              href="/spa-board"
              className="rounded-full bg-peach px-4 py-2 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
            >
              🫧 Mở Kanban Phòng Spa →
            </Link>
          </div>
        </div>

        {/* Thanh Timeline Kéo Thả Theo Khung Giờ */}
        {loading ? (
          <div className="mt-12 flex justify-center">
            <PawWalkLoader label="Đang đồng bộ lịch bồn tắm & bàn cắt..." />
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {QUICK_TIME_SLOTS.map((slotTime) => {
              const slotAppts = visibleAppointments.filter((a) => {
                const d = new Date(a.scheduledAt);
                const hh = String(d.getUTCHours()).padStart(2, '0');
                const mm = String(d.getUTCMinutes()).padStart(2, '0');
                const localHh = String(d.getHours()).padStart(2, '0');
                const localMm = String(d.getMinutes()).padStart(2, '0');
                return `${hh}:${mm}` === slotTime || `${localHh}:${localMm}` === slotTime;
              });

              const isHappyHourSlot = slotTime >= '09:00' && slotTime < '14:00';

              return (
                <div
                  key={slotTime}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (!draggingId) return;
                    const found = appointments.find((a) => a.id === draggingId);
                    if (found) {
                      void moveAppointmentToSlot(found, slotTime);
                    }
                    setDraggingId(null);
                  }}
                  className="grid gap-4 rounded-chubby border border-cream-border bg-white p-4 shadow-warm md:grid-cols-12"
                >
                  <div className="flex flex-col justify-center border-b border-cream-border pb-2 md:col-span-2 md:border-b-0 md:border-r md:pb-0">
                    <span className="text-lg font-extrabold text-cocoa">⏰ {slotTime}</span>
                    {isHappyHourSlot && (
                      <span className="mt-1 inline-block w-fit rounded-full bg-biscuit-soft px-2.5 py-0.5 text-[10px] font-extrabold text-cocoa">
                        ⚡ Happy Hour -15%
                      </span>
                    )}
                  </div>

                  <div className="space-y-3 md:col-span-10">
                    {slotAppts.length === 0 ? (
                      <p className="py-2 text-xs italic text-cocoa-sand">
                        Trống bồn tắm — Kéo thả lịch hẹn vào đây để chuyển sang khung {slotTime}
                      </p>
                    ) : (
                      slotAppts.map((appt) => (
                        <motion.div
                          key={appt.id}
                          layout
                          draggable
                          onDragStart={() => setDraggingId(appt.id)}
                          className="cursor-grab rounded-2xl border border-peach/40 bg-cream p-4 active:cursor-grabbing"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-peach-soft text-2xl">
                                {appt.petSpecies === PetSpecies.CAT ? '🐱' : '🐶'}
                              </span>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-extrabold text-cocoa">
                                    {appt.petName} ({appt.petBreed} • {appt.petWeightKg}kg)
                                  </p>
                                  <span className="rounded-full bg-lavender-soft px-2.5 py-0.5 text-[11px] font-extrabold text-cocoa">
                                    ⏱️ Chiếm bồn {appt.estimatedDurationMin} phút
                                  </span>
                                  {appt.happyHourDiscountVnd > 0 && (
                                    <span className="rounded-full bg-biscuit px-2.5 py-0.5 text-[11px] font-extrabold text-cocoa">
                                      ⚡ Đã giảm{' '}
                                      {appt.happyHourDiscountVnd.toLocaleString('vi-VN')}đ
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-cocoa-latte">
                                  {appt.serviceEmoji} {appt.serviceName} • Chủ: {appt.customerName}{' '}
                                  ({appt.customerPhone})
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <select
                                value=""
                                onChange={(e) => {
                                  if (e.target.value) {
                                    void moveAppointmentToSlot(appt, e.target.value);
                                  }
                                }}
                                className="rounded-full border border-cream-border bg-white px-3 py-1.5 text-xs font-bold text-cocoa"
                              >
                                <option value="">🕒 Đổi nhanh giờ...</option>
                                {QUICK_TIME_SLOTS.map((t) => (
                                  <option key={t} value={t}>
                                    Chuyển sang {t}
                                  </option>
                                ))}
                              </select>

                              {appt.status === AppointmentStatus.CONFIRMED ? (
                                <button
                                  type="button"
                                  onClick={() => void quickCheckInToSpa(appt)}
                                  className="rounded-full bg-mint px-4 py-1.5 text-xs font-extrabold text-white hover:bg-mint-dark"
                                >
                                  🐾 Check-in vào Phòng Spa
                                </button>
                              ) : (
                                <span className="rounded-full bg-mint-soft px-3 py-1 text-xs font-extrabold text-mint-dark">
                                  ● {appt.currentSpaStage || appt.status}
                                </span>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </AdminPortalNav>
  );
}
