'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AppointmentStatus,
  PetSpecies,
  PRECHECK_FLAG_META,
  PreCheckFlag,
  SPA_STAGE_TIMELINE,
  SpaAppointmentCardDto,
  SpaStage,
} from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';
import {
  advanceSpaStageApi,
  fetchAdminSpaAppointments,
  issueSpaReportCardApi,
  savePetFormulaApi,
  submitSpaPreCheckApi,
} from '@/lib/spa-admin-client';

const SWEET_NOTES_PRESETS = [
  'Hôm nay con nằm im hưởng thụ massage bọt xà phòng cực ngoan, thơm phức mùi Đào sữa!',
  'Con rất dũng cảm trước máy sấy, cắt lông xong tròn xoe như cục bông gòn ai nhìn cũng mê!',
  'Bé siêu quấn cô Groomer, phần lông bụng hơi khô nhẹ Ba Mẹ xịt dưỡng ẩm thêm cho con nhé!',
];

export default function GroomerSpaKanbanPage() {
  const [cards, setCards] = useState<SpaAppointmentCardDto[]>([]);
  const [activeCard, setActiveCard] = useState<SpaAppointmentCardDto | null>(null);
  const [loading, setLoading] = useState(true);

  // State Biên bản Pre-check 30s
  const [selectedFlags, setSelectedFlags] = useState<PreCheckFlag[]>([PreCheckFlag.NORMAL_HEALTHY]);
  const [preCheckNote, setPreCheckNote] = useState('');
  const [referToVet, setReferToVet] = useState(false);

  // State Công thức cắt riêng
  const [backBlade, setBackBlade] = useState('Lưỡi 6mm chừa độ phồng');
  const [faceTail, setFaceTail] = useState('Mặt Teddy tròn má phính, đuôi cục bông');
  const [scentUsed, setScentUsed] = useState('Đào sữa ngọt ngào (Peach Milk)');

  // State Phiếu Bé Ngoan 5 giây
  const [bathStars, setBathStars] = useState(5);
  const [dryerStars, setDryerStars] = useState(5);
  const [sweetNote, setSweetNote] = useState(SWEET_NOTES_PRESETS[0]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const list = await fetchAdminSpaAppointments();
      setCards(list);
      setActiveCard((prev) => {
        if (prev) {
          const updatedMatch = list.find((c) => c.id === prev.id);
          if (updatedMatch) return updatedMatch;
        }
        return list[0] || null;
      });
      setLoading(false);
    }
    void load();
    const onLive = () => void load();
    window.addEventListener('pawfect:live-update', onLive);
    window.addEventListener('pawfect:branch-filter-changed', onLive);
    return () => {
      window.removeEventListener('pawfect:live-update', onLive);
      window.removeEventListener('pawfect:branch-filter-changed', onLive);
    };
  }, []);

  function selectCard(card: SpaAppointmentCardDto) {
    setActiveCard(card);
    setSelectedFlags(card.preCheck?.flags || [PreCheckFlag.NORMAL_HEALTHY]);
    setPreCheckNote(card.preCheck?.staffNote || '');
    setReferToVet(card.preCheck?.referToVet || false);
    setBackBlade(card.savedFormula?.backBladeMm || 'Lưỡi 6mm thuận chiều');
    setFaceTail(card.savedFormula?.faceTailNote || 'Bo tròn gọn gàng');
    setScentUsed(card.savedFormula?.preferredScent || 'Đào sữa ngọt ngào (Peach Milk)');
    setToastMsg(null);
  }

  function toggleFlag(flag: PreCheckFlag) {
    setSelectedFlags((prev) => {
      const exists = prev.includes(flag);
      const next = exists ? prev.filter((f) => f !== flag) : [...prev, flag];
      if (PRECHECK_FLAG_META[flag].suggestsVetReferral && !exists) {
        setReferToVet(true);
      }
      return next.length > 0 ? next : [PreCheckFlag.NORMAL_HEALTHY];
    });
  }

  async function handleSavePreCheck() {
    if (!activeCard) return;
    await submitSpaPreCheckApi(activeCard.id, {
      flags: selectedFlags,
      photoUrls: [],
      staffNote: preCheckNote || 'Đã kiểm tra da lông 30s trước khi tắm',
      referToVet,
    });

    const updated: SpaAppointmentCardDto = {
      ...activeCard,
      status: AppointmentStatus.CHECKED_IN,
      currentSpaStage: SpaStage.CHECKED_IN,
      preCheck: {
        id: `pc-${Date.now()}`,
        flags: selectedFlags,
        photoUrls: [],
        staffNote: preCheckNote || 'Đã kiểm tra da lông 30s trước khi tắm',
        referToVet,
        customerConfirmedAt: null,
        createdAt: new Date().toISOString(),
      },
    };
    setActiveCard(updated);
    setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setToastMsg(
      referToVet
        ? '🩺 Đã gửi Biên bản 30s cho Ba Mẹ & Tạo cảnh báo mời Bác sĩ Thú y kiểm tra da/tai!'
        : '📋 Đã gửi Biên bản 30s về máy Ba Mẹ xác nhận 1 chạm!',
    );
  }

  async function handleMoveStage(stage: SpaStage) {
    if (!activeCard) return;
    const meta = SPA_STAGE_TIMELINE.find((s) => s.stage === stage);
    await advanceSpaStageApi(
      activeCard.id,
      stage,
      meta?.cuteSubtitleVi,
      'before-coat',
      stage === SpaStage.READY_SPARKLE ? 'after-groomed' : undefined,
    );

    const updated: SpaAppointmentCardDto = {
      ...activeCard,
      currentSpaStage: stage,
      status:
        stage === SpaStage.READY_SPARKLE
          ? AppointmentStatus.READY_FOR_PICKUP
          : AppointmentStatus.IN_PROGRESS,
      beforeImageUrl: 'before-coat',
      afterImageUrl:
        stage === SpaStage.READY_SPARKLE ? 'after-groomed' : activeCard.afterImageUrl,
    };
    setActiveCard(updated);
    setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setToastMsg(`${meta?.emoji} Đã bắn thông báo Realtime "${meta?.titleVi}" về máy khách!`);
  }

  async function handleSaveFormulaAndIssueReportCard() {
    if (!activeCard) return;
    await savePetFormulaApi(activeCard.petId, {
      backBladeMm: backBlade,
      faceTailNote: faceTail,
      preferredScent: scentUsed,
    });

    await issueSpaReportCardApi(activeCard.id, {
      bathCooperationStars: bathStars,
      dryerBraveryStars: dryerStars,
      scentUsed,
      groomerSweetNote: sweetNote,
      backBladeMm: backBlade,
      faceTailNote: faceTail,
    });

    const updated: SpaAppointmentCardDto = {
      ...activeCard,
      status: AppointmentStatus.COMPLETED,
      currentSpaStage: SpaStage.READY_SPARKLE,
      savedFormula: {
        preferredStyleName: activeCard.groomingStyleName,
        backBladeMm: backBlade,
        bellyBladeMm: '3mm gọn sạch',
        legsScissorNote: 'Cắt kéo tay',
        faceTailNote: faceTail,
        preferredScent: scentUsed,
        updatedByStaffName: 'Master Groomer',
      },
      spaReportCard: {
        id: `rc-${Date.now()}`,
        bathCooperationStars: bathStars,
        dryerBraveryStars: dryerStars,
        scentUsed,
        groomerSweetNote: sweetNote,
        roseStampUnlocked: true,
        sharedAt: null,
        createdAt: new Date().toISOString(),
      },
    };
    setActiveCard(updated);
    setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setToastMsg(
      `🌸 Đã lưu Công thức cắt riêng & gửi "Phiếu Bé Ngoan Đi Spa" đóng dấu hoa hồng cho gia đình bé ${activeCard.petName}!`,
    );
  }

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div>
          <h1 className="text-2xl font-extrabold text-cocoa md:text-3xl">
            🫧 Bảng Kanban Phòng Spa (Tối Ưu Thao Tác 1 Chạm Trên iPad)
          </h1>
          <p className="mt-1 text-sm text-cocoa-latte">
            Xem cảnh báo an toàn trước khi bật máy sấy, lập Biên bản 30s, bấm chuyển 5 bước dấu chân
            Realtime và cấp &quot;Phiếu Bé Ngoan Đi Spa&quot; chỉ trong 5 giây!
          </p>
        </div>

        {loading ? (
          <div className="mt-12 flex justify-center">
            <PawWalkLoader label="Đang chuẩn bị bồn tắm bọt thảo dược..." />
          </div>
        ) : (
          <>
            {/* Bảng Kanban 5 Cột Dấu Chân */}
            <div className="mt-6 grid gap-3 md:grid-cols-5">
              {SPA_STAGE_TIMELINE.map((col) => {
                const colCards = cards.filter((c) =>
                  col.stage === SpaStage.CHECKED_IN
                    ? !c.currentSpaStage || c.currentSpaStage === SpaStage.CHECKED_IN
                    : c.currentSpaStage === col.stage,
                );

                return (
                  <div
                    key={col.stage}
                    className="rounded-chubby border border-cream-border bg-white/80 p-3 shadow-sm"
                  >
                    <div className="flex items-center justify-between border-b border-cream-border pb-2">
                      <span className="text-xs font-extrabold text-cocoa">
                        {col.emoji} Bước {col.stepIndex}
                      </span>
                      <span className="rounded-full bg-peach-soft px-2 py-0.5 text-[11px] font-extrabold text-peach-hover">
                        {colCards.length} bé
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-bold text-cocoa-latte">{col.titleVi}</p>

                    <div className="mt-3 space-y-2.5">
                      {colCards.map((card) => {
                        const selected = activeCard?.id === card.id;
                        return (
                          <motion.button
                            key={card.id}
                            type="button"
                            layout
                            whileTap={{ scale: 0.96 }}
                            onClick={() => selectCard(card)}
                            className={`w-full rounded-2xl border p-3 text-left transition-all ${
                              selected
                                ? 'border-peach bg-cream-apricot shadow-warm'
                                : 'border-cream-border bg-white hover:border-peach/50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-extrabold text-cocoa">
                                {card.petSpecies === PetSpecies.CAT ? '🐱' : '🐶'} {card.petName}
                              </span>
                              <span className="text-[11px] font-bold text-cocoa-latte">
                                {card.petWeightKg}kg
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-cocoa-latte">{card.petBreed}</p>
                            {card.petInternalNotes && card.petInternalNotes[0] && (
                              <div className="mt-2 rounded-xl bg-biscuit-soft px-2 py-1 text-[10px] font-extrabold text-cocoa">
                                ⚠️ {card.petInternalNotes[0].warningTag}
                              </div>
                            )}
                            {card.spaReportCard && (
                              <div className="mt-1.5 rounded-xl bg-peach-soft px-2 py-0.5 text-[10px] font-extrabold text-peach-hover">
                                🌸 Đã cấp Phiếu Bé Ngoan
                              </div>
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bàn Thao Tác Chi Tiết Trên iPad Cho Bé Đang Chọn */}
            {activeCard && (
              <section className="mt-8 rounded-hero border-2 border-peach bg-white p-6 shadow-warm">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream-border pb-5">
                  <div>
                    <span className="rounded-full bg-peach-soft px-3 py-1 text-xs font-extrabold text-peach-hover">
                      Đang chăm sóc: {activeCard.bookingCode} • {activeCard.estimatedDurationMin}{' '}
                      phút
                    </span>
                    <h2 className="mt-2 text-2xl font-extrabold text-cocoa">
                      {activeCard.petSpecies === PetSpecies.CAT ? '🐱' : '🐶'} Bé{' '}
                      {activeCard.petName} ({activeCard.petBreed} • {activeCard.petWeightKg}kg)
                    </h2>
                    <p className="text-xs text-cocoa-latte">
                      {activeCard.serviceName} • Kiểu yêu cầu:{' '}
                      <strong className="text-cocoa">
                        {activeCard.groomingStyleName || 'Tắm dưỡng vệ sinh chuẩn'}
                      </strong>
                    </p>
                  </div>

                  {/* Nút bấm chuyển nhanh 5 bước dấu chân */}
                  <div className="flex flex-wrap gap-2">
                    {SPA_STAGE_TIMELINE.map((st) => {
                      const isCurr = activeCard.currentSpaStage === st.stage;
                      return (
                        <motion.button
                          key={st.stage}
                          type="button"
                          whileTap={{ scale: 0.93 }}
                          onClick={() => void handleMoveStage(st.stage)}
                          className={`rounded-full px-3.5 py-2 text-xs font-extrabold transition-all ${
                            isCurr
                              ? 'bg-peach text-white shadow-peach'
                              : 'border border-cream-border bg-cream text-cocoa hover:border-peach'
                          }`}
                        >
                          {st.emoji} Bước {st.stepIndex}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {toastMsg && (
                  <div className="mt-4 rounded-2xl bg-mint-soft px-4 py-3 text-xs font-extrabold text-mint-dark">
                    {toastMsg}
                  </div>
                )}

                {/* Cảnh báo an toàn nội bộ + Công thức cắt đã lưu */}
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-biscuit bg-biscuit-soft/60 p-4">
                    <p className="text-xs font-extrabold text-cocoa">
                      🛡️ GHI CHÚ AN TOÀN NỘI BỘ (ĐỌC KỸ TRƯỚC KHI TẮM/SẤY):
                    </p>
                    {(activeCard.petInternalNotes || []).length === 0 ? (
                      <p className="mt-1 text-xs text-cocoa-latte">Bé ngoan, không có lưu ý đặc biệt.</p>
                    ) : (
                      activeCard.petInternalNotes?.map((n) => (
                        <p key={n.id} className="mt-1.5 text-xs text-cocoa">
                          <strong>⚠️ {n.warningTag}:</strong> {n.content}
                        </p>
                      ))
                    )}
                  </div>

                  <div className="rounded-2xl bg-lavender-soft/60 p-4">
                    <p className="text-xs font-extrabold text-cocoa">
                      ✂️ CÔNG THỨC CẮT QUEN THUỘC CỦA BÉ LẦN TRƯỚC:
                    </p>
                    {activeCard.savedFormula ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-cocoa">
                        • Thân: <strong>{activeCard.savedFormula.backBladeMm}</strong>
                        <br />• Mặt & Đuôi: <strong>{activeCard.savedFormula.faceTailNote}</strong>
                        <br />• Hương yêu thích:{' '}
                        <strong>{activeCard.savedFormula.preferredScent}</strong>
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-cocoa-latte">
                        Bé đến cắt lần đầu — hãy lưu công thức sau buổi hôm nay nhé!
                      </p>
                    )}
                  </div>
                </div>

                {/* 2 Cột Tác Nghiệp iPad: Biên bản 30s trước tắm & Cấp Phiếu Bé Ngoan 5 giây */}
                <div className="mt-6 grid gap-6 lg:grid-cols-2">
                  {/* Khối 1: Biên bản kiểm tra da/lông 30 giây */}
                  <div className="rounded-2xl border border-cream-border bg-cream p-5">
                    <h3 className="text-base font-extrabold text-cocoa">
                      1️⃣ Biên Bản Kiểm Tra Da / Lông 30 Giây Trước Tắm
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(Object.keys(PRECHECK_FLAG_META) as PreCheckFlag[]).map((flag) => {
                        const meta = PRECHECK_FLAG_META[flag];
                        const active = selectedFlags.includes(flag);
                        return (
                          <button
                            key={flag}
                            type="button"
                            onClick={() => toggleFlag(flag)}
                            className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                              active
                                ? 'bg-peach text-white shadow-sm'
                                : 'border border-cream-border bg-white text-cocoa'
                            }`}
                          >
                            {meta.emoji} {meta.labelVi}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      value={preCheckNote}
                      onChange={(e) => setPreCheckNote(e.target.value)}
                      placeholder="Ghi chú nhanh gửi kèm ảnh cho Ba Mẹ..."
                      className="mt-3 w-full rounded-xl border border-cream-border bg-white px-3.5 py-2.5 text-xs text-cocoa"
                    />

                    <label className="mt-3 flex items-center gap-2 text-xs font-extrabold text-berry">
                      <input
                        type="checkbox"
                        checked={referToVet}
                        onChange={(e) => setReferToVet(e.target.checked)}
                      />
                      🩺 Đề xuất chuyển Bác sĩ Thú y khám da liễu / tai ngay tại trung tâm
                    </label>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => void handleSavePreCheck()}
                      className="mt-4 w-full rounded-full bg-mint py-2.5 text-xs font-extrabold text-white hover:bg-mint-dark"
                    >
                      📋 Gửi Biên Bản 30s Về Máy Khách Xác Nhận
                    </motion.button>
                  </div>

                  {/* Khối 2: Lưu Công thức cắt + Cấp Phiếu Bé Ngoan Đi Spa 5 giây */}
                  <div className="rounded-2xl border border-peach/40 bg-peach-soft/30 p-5">
                    <h3 className="text-base font-extrabold text-cocoa">
                      2️⃣ Lưu Công Thức Cắt & Cấp &quot;Phiếu Bé Ngoan Đi Spa&quot; 🌸
                    </h3>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <input
                        value={backBlade}
                        onChange={(e) => setBackBlade(e.target.value)}
                        placeholder="Thông số lưỡi lưng..."
                        className="rounded-xl border border-cream-border bg-white px-3 py-2 text-xs font-semibold text-cocoa"
                      />
                      <input
                        value={scentUsed}
                        onChange={(e) => setScentUsed(e.target.value)}
                        placeholder="Mùi nước hoa xịt dưỡng..."
                        className="rounded-xl border border-cream-border bg-white px-3 py-2 text-xs font-semibold text-cocoa"
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 text-xs">
                      <div>
                        <span className="font-bold text-cocoa">🛁 Hợp tác tắm: </span>
                        {[3, 4, 5].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setBathStars(s)}
                            className={`ml-1 rounded-lg px-2 py-0.5 font-extrabold ${
                              bathStars === s ? 'bg-biscuit text-cocoa' : 'bg-cream text-cocoa-latte'
                            }`}
                          >
                            {s}⭐
                          </button>
                        ))}
                      </div>
                      <div>
                        <span className="font-bold text-cocoa">💨 Dũng cảm sấy: </span>
                        {[3, 4, 5].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setDryerStars(s)}
                            className={`ml-1 rounded-lg px-2 py-0.5 font-extrabold ${
                              dryerStars === s
                                ? 'bg-biscuit text-cocoa'
                                : 'bg-cream text-cocoa-latte'
                            }`}
                          >
                            {s}⭐
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {SWEET_NOTES_PRESETS.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSweetNote(preset)}
                          className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-peach-hover hover:bg-peach-soft"
                        >
                          💬 Mẫu lời khen {idx + 1}
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={2}
                      value={sweetNote}
                      onChange={(e) => setSweetNote(e.target.value)}
                      className="mt-2 w-full rounded-xl border border-cream-border bg-white p-2.5 text-xs text-cocoa"
                    />

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => void handleSaveFormulaAndIssueReportCard()}
                      className="mt-3 w-full rounded-full bg-peach py-3 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
                    >
                      🌸 Hoàn Tất Spa • Đóng Dấu Hoa Hồng & Gửi Phiếu Bé Ngoan!
                    </motion.button>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </AdminPortalNav>
  );
}
