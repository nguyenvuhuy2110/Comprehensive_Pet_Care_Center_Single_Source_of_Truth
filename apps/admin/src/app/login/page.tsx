'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Lock, Scissors, ShieldCheck, Sparkles, Stethoscope } from 'lucide-react';
import {
  MULTI_BRANCH_STAFF_HINT,
  resolveHomePortalForRole,
  ROLE_PORTAL_ACCESS_MATRIX,
  UserRole,
} from '@pawfect/shared';
import { adminLoginRequest } from '@/lib/api-client';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';

export default function StaffWorkspaceLoginPage() {
  const router = useRouter();
  const [selectedBranchTab, setSelectedBranchTab] = useState<'ALL' | 'br-q1' | 'br-td' | 'br-q7'>(
    'br-q1',
  );
  const [identifier, setIdentifier] = useState('0900000001');
  const [password, setPassword] = useState('Pawfect@123');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const visibleAccounts = MULTI_BRANCH_STAFF_HINT.filter(
    (acc) =>
      acc.role === UserRole.ADMIN ||
      selectedBranchTab === 'ALL' ||
      acc.branchId === selectedBranchTab,
  );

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
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-10">
      <div className="grid overflow-hidden rounded-hero border border-cream-border bg-white shadow-warm lg:grid-cols-12">
        {/* Cột trái: Chọn nhanh tài khoản Chủ chuỗi & Nhân sự riêng từng cơ sở */}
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
                  Multi-Branch RBAC &amp; Realtime • v2.1
                </span>
                <h1 className="mt-1 text-2xl font-extrabold text-cocoa">
                  Cổng Nội Bộ Đa Cơ Sở Pawfect Care
                </h1>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-cocoa-latte">
              <strong className="text-cocoa">Chủ chuỗi (ADMIN)</strong> giám sát &amp; quản trị tất
              cả 3 cơ sở. <strong className="text-cocoa">Lễ tân, Groomer, Bác sĩ</strong> chỉ nhìn
              thấy và nhận thông báo Realtime của đúng cơ sở mình trực thuộc.
            </p>
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-cocoa">
                Chọn cơ sở để điền nhanh tài khoản nhân sự mẫu:
              </p>
              <div className="flex gap-1 rounded-full bg-white/80 p-1">
                {[
                  { id: 'br-q1' as const, label: 'Quận 1' },
                  { id: 'br-td' as const, label: 'Thảo Điền' },
                  { id: 'br-q7' as const, label: 'Quận 7' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedBranchTab(tab.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                      selectedBranchTab === tab.id
                        ? 'bg-peach text-white'
                        : 'text-cocoa-latte hover:text-cocoa'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-2">
              {visibleAccounts.map((acc) => {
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
                        : 'border-cream-border bg-white/70 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream">
                        {renderRoleIcon(acc.role)}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-extrabold text-cocoa">{acc.labelVi}</p>
                          <span className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-bold text-peach-hover">
                            {acc.branchShortVi}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-cocoa-latte">
                          Cổng: <span className="font-mono text-cocoa">{portalInfo.homePath}</span>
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

        {/* Cột phải: Form đăng nhập */}
        <form onSubmit={handleSubmit} className="flex flex-col justify-center p-8 lg:col-span-5">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-peach-soft text-peach-hover">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-xl font-extrabold text-cocoa">Đăng Nhập Ca Trực</h2>
            <p className="mt-1 text-xs text-cocoa-latte">
              Hỗ trợ cả tài khoản nhân sự mới do Admin cấp tại mục Phân Quyền Nhân Sự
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
              <label className="mb-1.5 block text-xs font-extrabold text-cocoa">
                Mật khẩu ca trực
              </label>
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
              {loading ? 'Đang xác thực quyền & cơ sở...' : 'Vào Cổng Chuyên Môn'}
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
