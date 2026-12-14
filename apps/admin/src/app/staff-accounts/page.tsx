'use client';

import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck, Unlock, UserPlus, Users } from 'lucide-react';
import {
  BranchSummaryDto,
  ROLE_PORTAL_ACCESS_MATRIX,
  StaffAccountSummaryDto,
  UserRole,
} from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import {
  createStaffAccountApi,
  fetchBranches,
  fetchStaffAccountsApi,
  updateStaffAccountStatusApi,
} from '@/lib/api-client';
import { getAdminBranchFilter } from '@/lib/live-admin-sync';

export default function StaffAccountsRbacPage() {
  const [staffList, setStaffList] = useState<StaffAccountSummaryDto[]>([]);
  const [branches, setBranches] = useState<BranchSummaryDto[]>([]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Pawfect@123');
  const [role, setRole] = useState<
    UserRole.RECEPTIONIST | UserRole.GROOMER | UserRole.VET | UserRole.ADMIN
  >(UserRole.GROOMER);
  const [branchId, setBranchId] = useState('br-q1');
  const [title, setTitle] = useState('Chuyên viên Spa & Tạo kiểu');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadStaff = () => {
      Promise.all([fetchStaffAccountsApi(), fetchBranches()]).then(([st, br]) => {
        const bf = getAdminBranchFilter();
        setStaffList(bf ? st.filter((x) => x.role === UserRole.ADMIN || x.branchId === bf) : st);
        setBranches(br);
        if (br.length > 0 && !bf) setBranchId(br[0].id);
        else if (bf) setBranchId(bf);
      });
    };
    loadStaff();
    window.addEventListener('pawfect:live-update', loadStaff);
    window.addEventListener('pawfect:branch-filter-changed', loadStaff);
    return () => {
      window.removeEventListener('pawfect:live-update', loadStaff);
      window.removeEventListener('pawfect:branch-filter-changed', loadStaff);
    };
  }, []);

  async function handleCreateStaff(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) return;
    const created = await createStaffAccountApi({
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim() || null,
      password,
      role,
      branchId,
      title: title.trim() || 'Nhân sự chuyên môn',
      specialties: [],
    });
    setStaffList((prev) => [...prev, created]);
    setFullName('');
    setPhone('');
    setEmail('');
    setToast(
      `Đã cấp tài khoản ${created.role} cho ${created.fullName} (Khóa cứng phạm vi: ${created.branchName})!`,
    );
  }

  async function handleToggleActive(staff: StaffAccountSummaryDto) {
    if (staff.role === UserRole.ADMIN) return;
    const nextActive = !staff.isActive;
    await updateStaffAccountStatusApi(staff.id, { isActive: nextActive });
    setStaffList((prev) =>
      prev.map((s) => (s.id === staff.id ? { ...s, isActive: nextActive } : s)),
    );
    setToast(
      nextActive
        ? `Đã mở khóa ca trực cho ${staff.fullName}.`
        : `Đã khóa tài khoản & thu hồi ngay Refresh Token của ${staff.fullName}!`,
    );
  }

  async function handleTransferBranch(staff: StaffAccountSummaryDto, nextBranchId: string) {
    if (staff.role === UserRole.ADMIN) return;
    await updateStaffAccountStatusApi(staff.id, { branchId: nextBranchId });
    const targetBranch = branches.find((b) => b.id === nextBranchId);
    setStaffList((prev) =>
      prev.map((s) =>
        s.id === staff.id
          ? { ...s, branchId: nextBranchId, branchName: targetBranch?.name || nextBranchId }
          : s,
      ),
    );
    setToast(
      `Đã điều chuyển ${staff.fullName} (${staff.role}) sang ${targetBranch?.name || nextBranchId}!`,
    );
  }

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <section className="rounded-hero border border-cream-border bg-white p-7 shadow-warm">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-biscuit-soft px-3.5 py-1 text-xs font-extrabold text-cocoa">
            <ShieldCheck className="h-4 w-4 text-peach-hover" />
            <span>Quản Trị Phân Quyền RBAC &amp; Cô Lập Chi Nhánh (Chỉ Chủ Chuỗi ADMIN)</span>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold text-cocoa">
            Quản Lý Tài Khoản Nhân Viên &amp; Phạm Vi Quyền Hạn
          </h1>
          <p className="mt-1 text-sm text-cocoa-latte">
            Cấp mới tài khoản theo đúng chức danh, giới hạn cơ sở làm việc và khóa tức thì nhân sự
            nghỉ việc để bảo vệ tuyệt đối dữ liệu khách hàng của trung tâm.
          </p>

          {toast && (
            <div className="mt-4 rounded-2xl bg-mint-soft px-4 py-2.5 text-xs font-extrabold text-mint-dark">
              {toast}
            </div>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Cột trái: Form cấp tài khoản nhân sự mới */}
          <form
            onSubmit={handleCreateStaff}
            className="space-y-4 rounded-chubby border border-cream-border bg-white p-6 shadow-sm lg:col-span-5"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-peach-hover" />
              <h2 className="text-base font-extrabold text-cocoa">Cấp Tài Khoản Nhân Sự Mới</h2>
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold text-cocoa">Họ và tên</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                placeholder="VD: Nguyễn Thu Hà"
                className="w-full rounded-2xl border border-cream-border bg-cream px-3.5 py-2.5 text-xs font-semibold text-cocoa outline-none focus:border-peach"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-cocoa">Số điện thoại</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  placeholder="0909xxxxxx"
                  className="w-full rounded-2xl border border-cream-border bg-cream px-3.5 py-2.5 text-xs font-semibold text-cocoa outline-none focus:border-peach"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-extrabold text-cocoa">
                  Mật khẩu khởi tạo
                </label>
                <input
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  className="w-full rounded-2xl border border-cream-border bg-cream px-3.5 py-2.5 text-xs font-semibold text-cocoa outline-none focus:border-peach"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-cocoa">
                  Vai trò (Tách cổng riêng)
                </label>
                <select
                  value={role}
                  onChange={(e) =>
                    setRole(
                      e.target.value as
                        | UserRole.RECEPTIONIST
                        | UserRole.GROOMER
                        | UserRole.VET
                        | UserRole.ADMIN,
                    )
                  }
                  className="w-full rounded-2xl border border-cream-border bg-cream px-3 py-2.5 text-xs font-extrabold text-cocoa outline-none focus:border-peach"
                >
                  <option value={UserRole.RECEPTIONIST}>Lễ Tân &amp; POS</option>
                  <option value={UserRole.GROOMER}>Chuyên Viên Spa (Ẩn SĐT khách)</option>
                  <option value={UserRole.VET}>Bác Sĩ Thú Y</option>
                  <option value={UserRole.ADMIN}>Quản Trị Chủ Chuỗi</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-cocoa">
                  Cơ sở trực thuộc
                </label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full rounded-2xl border border-cream-border bg-cream px-3 py-2.5 text-xs font-extrabold text-cocoa outline-none focus:border-peach"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold text-cocoa">Chức danh</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full rounded-2xl border border-cream-border bg-cream px-3.5 py-2.5 text-xs font-semibold text-cocoa outline-none focus:border-peach"
              />
            </div>

            <div className="rounded-2xl bg-cream p-3 text-[11px] text-cocoa-latte">
              <strong className="text-cocoa">Quyền được mở cho {role}:</strong> Chỉ được phép vào
              cổng{' '}
              <span className="font-mono font-bold text-peach-hover">
                {ROLE_PORTAL_ACCESS_MATRIX[role].homePath}
              </span>{' '}
              ({ROLE_PORTAL_ACCESS_MATRIX[role].allowedRoutePrefixes.join(', ')}).
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-peach py-3 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
            >
              + Cấp Tài Khoản &amp; Kích Hoạt Phân Quyền
            </button>
          </form>

          {/* Cột phải: Danh sách tài khoản nhân sự toàn chuỗi */}
          <section className="space-y-3 rounded-chubby border border-cream-border bg-white p-6 shadow-sm lg:col-span-7">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-cocoa" />
                <h2 className="text-base font-extrabold text-cocoa">
                  Danh Sách Nhân Sự Nội Bộ ({staffList.length})
                </h2>
              </div>
            </div>

            <div className="space-y-3">
              {staffList.map((st) => {
                const roleKey = st.role as Exclude<UserRole, UserRole.CUSTOMER>;
                const matrix = ROLE_PORTAL_ACCESS_MATRIX[roleKey];
                return (
                  <div
                    key={st.id}
                    className={`rounded-2xl border p-4 transition ${
                      st.isActive
                        ? 'border-cream-border bg-cream'
                        : 'border-berry/30 bg-berry-soft/40 opacity-75'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-extrabold text-cocoa">{st.fullName}</p>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-peach-hover">
                            {st.role}
                          </span>
                          {!st.isActive && (
                            <span className="rounded-full bg-berry px-2 py-0.5 text-[10px] font-extrabold text-white">
                              ĐÃ KHÓA
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs font-semibold text-cocoa-latte">
                          {st.title || 'Nhân sự'} • SĐT: {st.phone} • Cơ sở:{' '}
                          <strong className="text-cocoa">
                            {st.branchName || 'Toàn chuỗi'}
                          </strong>
                        </p>
                        <p className="mt-1 text-[11px] text-cocoa-latte">
                          Cổng được phép vào:{' '}
                          <span className="font-mono font-bold text-cocoa">{matrix.homePath}</span>
                        </p>
                      </div>

                      {st.role !== UserRole.ADMIN && (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={st.branchId || 'br-q1'}
                            onChange={(e) => void handleTransferBranch(st, e.target.value)}
                            className="rounded-full border border-cream-border bg-white px-3 py-1.5 text-xs font-bold text-cocoa outline-none focus:border-peach"
                          >
                            {branches.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.code} • {b.name.split(' —')[0]}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => handleToggleActive(st)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                              st.isActive
                                ? 'border border-berry/40 bg-white text-berry hover:bg-berry-soft'
                                : 'bg-mint text-white hover:bg-mint-dark'
                            }`}
                          >
                            {st.isActive ? (
                              <>
                                <Lock className="h-3.5 w-3.5" />
                                <span>Khóa ca trực</span>
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3.5 w-3.5" />
                                <span>Mở khóa lại</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </AdminPortalNav>
  );
}
