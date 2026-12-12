'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { DEMO_ACCOUNTS_HINT, UserRole } from '@pawfect/shared';
import { adminLoginRequest } from '@/lib/api-client';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('0900000001');
  const [password, setPassword] = useState('Pawfect@123');
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.ADMIN);
  const [selectedLabel, setSelectedLabel] = useState<string>('Nguyễn Minh Quân (Chủ Chuỗi)');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const staffAccounts = DEMO_ACCOUNTS_HINT.filter((acc) => acc.role !== UserRole.CUSTOMER);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    const { session, isDemoFallback } = await adminLoginRequest(
      identifier,
      password,
      selectedRole,
      selectedLabel,
    );
    setLoading(false);

    setFeedback(
      isDemoFallback
        ? `Đã đăng nhập phiên trải nghiệm nhanh: ${session.user.fullName}`
        : `Chào mừng quay lại, ${session.user.fullName}!`,
    );

    // Phân luồng thông minh theo đúng vai trò nhân sự
    if (session.user.role === UserRole.ADMIN) {
      router.push('/branches');
    } else {
      router.push('/pets');
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-12">
      <div className="grid overflow-hidden rounded-hero border border-cream-border bg-white shadow-warm md:grid-cols-2">
        {/* Cột trái: Chào mừng dễ thương */}
        <div className="flex flex-col justify-between bg-cream-apricot p-8">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-extrabold text-peach-hover shadow-sm">
              🐾 Pawfect Care Staff Portal
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight text-cocoa">
              Đăng Nhập Phân Luồng 4 Vai Trò Nhân Sự
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-cocoa-latte">
              Mỗi vai trò (Chủ chuỗi, Lễ tân, Chuyên viên Spa, Bác sĩ Thú y) được phân quyền rõ ràng
              để bảo vệ dữ liệu y tế và an toàn khi chăm sóc các bé.
            </p>
          </div>

          <div className="mt-8 space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-cocoa-latte">
              ⚡ Chọn nhanh tài khoản mẫu 1 chạm:
            </p>
            <div className="grid grid-cols-1 gap-2">
              {staffAccounts.map((acc) => {
                const active = identifier === acc.phone;
                return (
                  <motion.button
                    key={acc.phone}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      setIdentifier(acc.phone);
                      setPassword(acc.passwordHint);
                      setSelectedRole(acc.role);
                      setSelectedLabel(acc.labelVi);
                    }}
                    className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left text-xs transition-all ${
                      active
                        ? 'border-peach bg-white font-extrabold text-cocoa shadow-sm'
                        : 'border-cream-border bg-white/60 text-cocoa-latte hover:bg-white'
                    }`}
                  >
                    <span>
                      {acc.emoji} {acc.labelVi}
                    </span>
                    <span className="rounded-full bg-cream px-2.5 py-0.5 font-mono text-[11px] text-cocoa">
                      {acc.phone}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Cột phải: Form đăng nhập */}
        <form onSubmit={handleSubmit} className="flex flex-col justify-center p-8">
          <div className="text-center">
            <motion.div
              animate={{ rotate: [-5, 5, -5] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              className="text-5xl"
            >
              🐶🩺
            </motion.div>
            <h2 className="mt-3 text-2xl font-extrabold text-cocoa">Chào ngày mới ấm áp!</h2>
            <p className="mt-1 text-xs text-cocoa-latte">
              Nhập Số điện thoại hoặc Email nhân sự để vào ca trực
            </p>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-cocoa">
                Số điện thoại hoặc Email
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="0900000001 hoặc admin@pawfectcare.vn"
                className="w-full rounded-2xl border border-cream-border bg-cream px-4 py-3 text-sm font-semibold text-cocoa outline-none focus:border-peach"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-cocoa">Mật khẩu</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-2xl border border-cream-border bg-cream px-4 py-3 text-sm font-semibold text-cocoa outline-none focus:border-peach"
                required
              />
            </div>

            {loading ? (
              <div className="flex justify-center">
                <PawWalkLoader label="Đang mở cửa trung tâm Pawfect Care..." />
              </div>
            ) : (
              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 260, damping: 12 }}
                className="w-full rounded-full bg-peach py-3.5 text-sm font-extrabold text-white shadow-peach hover:bg-peach-hover"
              >
                🐾 Vào Bàn Làm Việc Ngay
              </motion.button>
            )}

            {feedback && (
              <p className="rounded-2xl bg-mint-soft px-4 py-2.5 text-center text-xs font-bold text-mint-dark">
                {feedback}
              </p>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}
