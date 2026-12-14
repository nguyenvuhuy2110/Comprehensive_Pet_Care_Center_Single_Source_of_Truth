import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 text-center">
      <p className="rounded-full bg-peach-soft px-4 py-1 text-xs font-extrabold text-peach-hover">
        404 • Pawfect Care
      </p>
      <h1 className="mt-4 text-2xl font-extrabold text-cocoa">
        Không tìm thấy trang bạn yêu cầu
      </h1>
      <p className="mt-2 text-sm text-cocoa-latte">
        Đường dẫn có thể đã thay đổi hoặc bạn không có quyền truy cập mục này.
      </p>
      <Link
        href="/login"
        className="mt-6 rounded-full bg-peach px-6 py-3 text-sm font-extrabold text-white shadow-peach hover:bg-peach-hover"
      >
        Quay về Cổng Đăng Nhập →
      </Link>
    </main>
  );
}
