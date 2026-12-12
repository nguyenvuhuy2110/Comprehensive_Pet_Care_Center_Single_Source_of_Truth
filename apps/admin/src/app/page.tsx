'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { resolveHomePortalForRole } from '@pawfect/shared';
import { getStoredAdminUser } from '@/lib/api-client';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';

/**
 * Trang gốc `/` tự động phân luồng sang đúng cổng của vai trò đã xác thực
 * (Song song với Next.js Edge Middleware ở tầng Server)
 */
export default function PortalRootRouterPage() {
  const router = useRouter();

  useEffect(() => {
    const user = getStoredAdminUser();
    if (!user) {
      router.replace('/login');
      return;
    }
    router.replace(resolveHomePortalForRole(user.role));
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-cream">
      <PawWalkLoader label="Đang chuyển vào cổng tác nghiệp chuyên môn..." />
    </main>
  );
}
