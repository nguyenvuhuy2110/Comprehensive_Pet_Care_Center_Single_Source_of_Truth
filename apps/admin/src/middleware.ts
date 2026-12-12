import { NextRequest, NextResponse } from 'next/server';
import {
  isWebRouteAllowedForRole,
  resolveHomePortalForRole,
  UserRole,
} from '@pawfect/shared';

const TOKEN_COOKIE = 'pawfect_portal_token';
const ROLE_COOKIE = 'pawfect_portal_role';

const VALID_STAFF_ROLES = new Set<string>([
  UserRole.ADMIN,
  UserRole.RECEPTIONIST,
  UserRole.GROOMER,
  UserRole.VET,
]);

/**
 * Next.js Edge Security Middleware — Khóa Cửa & Cô Lập Tuyệt Đối 4 Cổng Nhân Sự:
 * 1. Đường dẫn công khai duy nhất: `/login`, `/pet-tag/*` (quét vòng cổ bé đi lạc) & tài nguyên tĩnh.
 * 2. Chưa đăng nhập (không có cookie token + role hợp lệ) -> Đẩy thẳng về `/login` (không bao giờ lọt vào trang nội bộ!).
 * 3. Đã đăng nhập -> Tự điều hướng `/` về đúng cổng nghề nghiệp (`/portal/admin`, `/portal/reception`, `/portal/groomer`, `/portal/vet`).
 * 4. Cố tình gõ URL sang phòng ban khác (VD: Groomer gõ `/dashboard`, `/staff-kpi`, `/vet-clinic`, `/pos-shop`) -> Chặn cứng & trả về cổng của mình kèm cảnh báo bảo mật!
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Tài nguyên tĩnh & Trang quét vòng cổ QR thú cưng đi lạc công khai
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/pet-tag') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  const rawRole = request.cookies.get(ROLE_COOKIE)?.value;
  const hasValidStaffSession = Boolean(token && rawRole && VALID_STAFF_ROLES.has(rawRole));

  // 2. Trang /login: Nếu đã đăng nhập rồi thì đưa thẳng vào đúng Cổng tác nghiệp của nhân sự đó
  if (pathname === '/login') {
    if (hasValidStaffSession) {
      const homeUrl = request.nextUrl.clone();
      homeUrl.pathname = resolveHomePortalForRole(rawRole as UserRole);
      homeUrl.search = '';
      return NextResponse.redirect(homeUrl);
    }
    return NextResponse.next();
  }

  // 3. Mọi trang nội bộ khác: Chưa đăng nhập -> Chặn 100%, bắt buộc về /login
  if (!hasValidStaffSession) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const staffRole = rawRole as UserRole;
  const roleHomePath = resolveHomePortalForRole(staffRole);

  // 4. Gõ trang gốc `/` -> Điều hướng tự động vào đúng cổng nghề nghiệp của nhân sự
  if (pathname === '/') {
    const dest = request.nextUrl.clone();
    dest.pathname = roleHomePath;
    return NextResponse.redirect(dest);
  }

  // 5. Kiểm tra Ma trận Phân quyền Cứng (ROLE_PORTAL_ACCESS_MATRIX)
  if (!isWebRouteAllowedForRole(pathname, staffRole)) {
    const deniedRedirect = request.nextUrl.clone();
    deniedRedirect.pathname = roleHomePath;
    deniedRedirect.searchParams.set('denied', pathname);
    return NextResponse.redirect(deniedRedirect);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
