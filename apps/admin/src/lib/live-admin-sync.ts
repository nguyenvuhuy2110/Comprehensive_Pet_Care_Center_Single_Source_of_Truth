import {
  LiveCenterSnapshotDto,
  LiveNotificationDto,
  UserRole,
} from '@pawfect/shared';
import { getStoredAccessToken, getStoredAdminUser } from './api-client';

export const ADMIN_API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const ADMIN_BRANCH_FILTER_KEY = 'pawfect_admin_branch_filter';

export function getEffectiveAdminBranchFilter(): string {
  if (typeof window === 'undefined') return 'ALL';
  const user = getStoredAdminUser();
  if (!user) return 'ALL';
  // Nhân viên cơ sở (RECEPTIONIST / GROOMER / VET) luôn bị khóa cứng vào đúng chi nhánh của mình!
  if (user.role !== UserRole.ADMIN) {
    return user.branchId || 'br-q1';
  }
  return window.localStorage.getItem(ADMIN_BRANCH_FILTER_KEY) || 'ALL';
}

export function setAdminGlobalBranchFilter(branchIdOrAll: string): void {
  if (typeof window === 'undefined') return;
  const user = getStoredAdminUser();
  if (!user || user.role !== UserRole.ADMIN) return;
  window.localStorage.setItem(ADMIN_BRANCH_FILTER_KEY, branchIdOrAll);
  window.dispatchEvent(
    new CustomEvent('pawfect:branch-filter-changed', { detail: { branchId: branchIdOrAll } }),
  );
}

export function getAdminBranchFilter(): string | null {
  const effective = getEffectiveAdminBranchFilter();
  return effective === 'ALL' ? null : effective;
}

export function setAdminBranchFilter(branchId: string | null): void {
  setAdminGlobalBranchFilter(branchId || 'ALL');
}

export async function fetchLiveCenterSnapshot(
  explicitBranchId?: string,
): Promise<LiveCenterSnapshotDto | null> {
  const token = getStoredAccessToken();
  if (!token) return null;
  const branchParam = explicitBranchId ?? getEffectiveAdminBranchFilter();
  const query =
    branchParam && branchParam !== 'ALL'
      ? `?branchId=${encodeURIComponent(branchParam)}`
      : '';
  try {
    const res = await fetch(`${ADMIN_API_BASE}/live/snapshot${query}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.ok) {
      return (await res.json()) as LiveCenterSnapshotDto;
    }
  } catch {
    // API offline fallback
  }
  return null;
}

export const fetchLiveAdminSnapshot = fetchLiveCenterSnapshot;

export async function markLiveNotificationsReadApi(notificationId?: string): Promise<void> {
  const token = getStoredAccessToken();
  if (!token) return;
  try {
    await fetch(`${ADMIN_API_BASE}/live/notifications/read`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ notificationId }),
    });
  } catch {
    // ignore
  }
}

export async function broadcastAdminPromoToCustomersApi(payload: {
  targetCustomerId?: string;
  title: string;
  body: string;
}): Promise<LiveNotificationDto | null> {
  const token = getStoredAccessToken();
  if (!token) return null;
  const res = await fetch(`${ADMIN_API_BASE}/live/admin/broadcast`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  return (await res.json()) as LiveNotificationDto;
}

export function playSoftNotificationChime(isUrgent = false): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const tones = isUrgent ? [740, 988, 740, 988] : [659.25, 880];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.13);
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.13);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.13 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.13);
      osc.stop(ctx.currentTime + idx * 0.13 + 0.12);
    });
  } catch {
    // Browser autoplay restriction safe
  }
}
