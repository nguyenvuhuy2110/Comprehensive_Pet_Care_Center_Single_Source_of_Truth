'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  AppointmentStatus,
  AuthUserProfileDto,
  PetSpecies,
  SpaAppointmentCardDto,
  SpaStage,
  UserRole,
} from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';
import { getStoredAdminUser } from '@/lib/api-client';
import { getEffectiveAdminBranchFilter } from '@/lib/live-admin-sync';
import {
  advanceSpaStageApi,
  fetchAdminSpaAppointments,
  rescheduleSpaAppointmentApi,
} from '@/lib/spa-admin-client';

const QUICK_TIME_SLOTS = ['08:30', '09:30', '11:00', '13:30', '14:00', '15:30', '17:30'];

export default function ReceptionCalendarPage() {
  const [viewer, setViewer] = useState<AuthUserProfileDto | null>(null);
  const [appointments, setAppointments] = useState<SpaAppointmentCardDto[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const loadSchedule = useCallback(async () => {
    const branchId = getEffectiveAdminBranchFilter();
    const data = await fetchAdminSpaAppointments({
      branchId: branchId === 'ALL' ? undefined : branchId,
    });
    setAppointments(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    setViewer(getStoredAdminUser());
    void loadSchedule();

    const onLive = () => void loadSchedule();
    window.addEventListener('pawfect:live-update', onLive);
    window.addEventListener('pawfect:branch-filter-changed', onLive);
    return () => {
      window.removeEventListener('pawfect:live-update', onLive);
      window.removeEventListener('pawfect:branch-filter-changed', onLive);
    };
  }, [loadSchedule]);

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
    setToast(`Đã dời lịch ${appt.bookingCode} sang khung ${newHhMm} & báo Realtime cho khách!`);
  }

  async function quickCheckInToSpa(appt: SpaAppointmentCardDto) {
    await advanceSpaStageApi(
      appt.id,
      SpaStage.CHECKED_IN,
      'Lễ tân đã đón bé & bàn giao vào Phòng Spa',
    );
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
    setToast(
      `Đã Check-in bé ${appt.petName} vào Phòng Spa — Màn hình iPad Groomer & iPhone khách đã nhảy Realtime!`,
    );
  }

  const isAdmin = viewer?.role === UserRole.ADMIN;

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-cocoa md:text-3xl">
              Lịch Hẹn &amp; Điều Phối Bồn Tắm Cơ Sở
            </h1>
            <p className="mt-1 text-sm text-cocoa-latte">
              {isAdmin
                ? 'Chế độ Chủ chuỗi: Xem lịch hẹn Realtime toàn chuỗi hoặc lọc riêng từng cơ sở trên thanh Header.'
                : `Đang khóa phạm vi hiển thị riêng cho ${viewer?.branchName || 'cơ sở của bạn'} (Nhân viên không thấy lịch của cơ sở khác).`}
            </p>
          </div>

          {isAdmin && (
            <Link
              href="/spa-board"
              className="rounded-full bg-peach px-4 py-2 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
            >
              Mở Bảng Kanban Phòng Spa →
            </Link>
          )}
        </div>

        {toast && (
          <div className="mt-4 rounded-2xl bg-mint-soft px-4 py-3 text-xs font-extrabold text-mint-dark">
            {toast}
          </div>
        )}

        {loading ? (
          <div className="mt-12 flex justify-center">
            <PawWalkLoader label="Đang đồng bộ lịch bồn tắm Realtime..." />
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {QUICK_TIME_SLOTS.map((slotTime) => {
              const slotAppts = appointments.filter((a) => {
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
                    <span className="text-lg font-extrabold text-cocoa">{slotTime}</span>
                    {isHappyHourSlot && (
                      <span className="mt-1 inline-block w-fit rounded-full bg-biscuit-soft px-2.5 py-0.5 text-[10px] font-extrabold text-cocoa">
                        Happy Hour -15%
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
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-peach-hover">
                                  {appt.bookingCode}
                                </span>
                                <span className="rounded-full bg-peach-soft px-2.5 py-0.5 text-[11px] font-extrabold text-cocoa">
                                  {appt.branchName}
                                </span>
                                <p className="text-sm font-extrabold text-cocoa">
                                  Bé {appt.petName} (
                                  {appt.petSpecies === PetSpecies.CAT ? 'Mèo' : 'Cún'} •{' '}
                                  {appt.petBreed} • {appt.petWeightKg}kg)
                                </p>
                                <span className="rounded-full bg-lavender-soft px-2.5 py-0.5 text-[11px] font-extrabold text-cocoa">
                                  {appt.estimatedDurationMin} phút
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-cocoa-latte">
                                {appt.serviceName} • Khách: <strong>{appt.customerName}</strong> (
                                {appt.customerPhone}) • Giá:{' '}
                                <strong className="text-peach-hover">
                                  {appt.finalPriceVnd.toLocaleString('vi-VN')}đ
                                </strong>
                              </p>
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
                                <option value="">Đổi khung giờ...</option>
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
                                  Check-in vào Phòng Spa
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
