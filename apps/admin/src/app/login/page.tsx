'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, ShieldCheck, Sparkles, Stethoscope, Scissors, Building2 } from 'lucide-react';
import {
  DEMO_ACCOUNTS_HINT,
  resolveHomePortalForRole,
  ROLE_PORTAL_ACCESS_MATRIX,
  UserRole,
} from '@pawfect/shared';
import { adminLoginRequest } from '@/lib/api-client';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';

export default function StaffWorkspaceLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('0900000001');
  const [password, setPassword] = useState('Pawfect@123');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const staffAccounts = DEMO_ACCOUNTS_HINT.filter((acc) => acc.role !== UserRole.CUSTOMER);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const { session } = await adminLoginRequest(identifier, password);
      const targetPortal = resolveHomePortalForRole(session.user.role);
      router.replace(targetPortal);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể xác thực tài khoản nhân sự, vui lòng kiểm tra lại.',
      );
    } finally {
      setLoading(false);
    }
  }

  function renderRoleIcon(role: UserRole) {
    switch (role) {
      case UserRole.ADMIN:
        return <Building2 className="h-4 w-4 text-peach-hover" />;
      case UserRole.RECEPTIONIST:
        return <Sparkles className="h-4 w-4 text-peach-hover" />;
      case UserRole.GROOMER:
        return <Scissors className="h-4 w-4 text-cocoa" />;
      default:
        return <Stethoscope className="h-4 w-4 text-mint-dark" />;
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-12">
      <div className="grid overflow-hidden rounded-hero border border-cream-border bg-white shadow-warm lg:grid-cols-12">
        {/* Cột trái: Giới thiệu Kiến trúc Tách Biệt 4 Cổng Nội Bộ */}
        <div className="flex flex-col justify-between bg-cream-apricot p-8 lg:col-span-7">
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/logo-3d.png"
                alt="Pawfect Care"
                className="h-14 w-14 rounded-2xl border-2 border-white object-cover shadow-md"
              />
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-peach-hover shadow-sm">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  RBAC Security Gate • v1.2.0
                </span>
                <h1 className="mt-1 text-2xl font-extrabold text-cocoa">
                  Cổng Nội Bộ Pawfect Care Center
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-cocoa-latte">
              Hệ thống tự động nhận diện chức vụ &amp; chi nhánh công tác từ JWT để chuyển vào{' '}
              <strong className="text-cocoa">4 không gian làm việc cô lập hoàn toàn</strong>. Nhân
              viên phòng tắm không thể xem doanh thu hay sao chép danh bạ SĐT khách VIP.
            </p>
          </div>

          <div className="mt-6 space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-cocoa-latte">
              Điền nhanh 4 vai trò mẫu để kiểm chứng phân quyền tách cổng:
            </p>
            <div className="grid gap-2">
              {staffAccounts.map((acc) => {
                const active = identifier === acc.phone;
                const roleKey = acc.role as Exclude<UserRole, UserRole.CUSTOMER>;
                const portalInfo = ROLE_PORTAL_ACCESS_MATRIX[roleKey];
                return (
                  <button
                    key={acc.phone}
                    type="button"
                    onClick={() => {
                      setIdentifier(acc.phone);
                      setPassword(acc.passwordHint);
                      setErrorMsg(null);
                    }}
                    className={`flex items-center justify-between rounded-2xl border p-3 text-left transition-all ${
                      active
                        ? 'border-peach bg-white shadow-sm'
                        : 'border-cream-border bg-white/65 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream">
                        {renderRoleIcon(acc.role)}
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-cocoa">{acc.labelVi}</p>
                        <p className="text-[11px] font-medium text-cocoa-latte">
                          Vào thẳng: <span className="font-mono text-peach-hover">{portalInfo.homePath}</span>
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-cream px-2.5 py-1 font-mono text-[11px] font-bold text-cocoa">
                      {acc.phone}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Cột phải: Form xác thực bảo mật */}
        <form onSubmit={handleSubmit} className="flex flex-col justify-center p-8 lg:col-span-5">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-peach-soft text-peach-hover">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-xl font-extrabold text-cocoa">Xác Thực Ca Làm Việc</h2>
            <p className="mt-1 text-xs text-cocoa-latte">
              Bảo vệ bởi Rate Limiter chống dò mật khẩu &amp; Edge Middleware
            </p>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-cocoa">
                Số điện thoại hoặc Email nhân sự
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                className="w-full rounded-2xl border border-cream-border bg-cream px-4 py-3 text-sm font-semibold text-cocoa outline-none focus:border-peach focus:bg-white"
                placeholder="VD: 0900000001"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-cocoa">Mật khẩu ca trực</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-2xl border border-cream-border bg-cream px-4 py-3 text-sm font-semibold text-cocoa outline-none focus:border-peach focus:bg-white"
                placeholder="••••••••"
              />
            </div>

            {errorMsg && (
              <div className="rounded-2xl border border-berry/30 bg-berry-soft px-4 py-3 text-xs font-bold text-berry">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-peach py-3.5 text-sm font-extrabold text-white shadow-peach transition hover:bg-peach-hover disabled:opacity-60"
            >
              {loading ? 'Đang kiểm tra phân quyền...' : 'Đăng Nhập Vào Cổng Chuyên Môn'}
            </button>

            {loading && (
              <div className="flex justify-center pt-1">
                <PawWalkLoader label="Đang mở không gian làm việc..." />
              </div>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}
