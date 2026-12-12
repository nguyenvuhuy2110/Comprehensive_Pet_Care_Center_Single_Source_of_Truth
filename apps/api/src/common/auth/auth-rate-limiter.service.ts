import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

interface AttemptBucket {
  failedCount: number;
  windowStartedAt: number;
  lockedUntil: number;
}

/**
 * Bảo mật Chống Tấn Công Dò Mật Khẩu Brute-Force (Auth Rate Limiter):
 * - Nếu 1 địa chỉ IP hoặc tài khoản đăng nhập sai liên tiếp 5 lần trong vòng 5 phút -> Khóa tạm 5 phút (HTTP 429).
 * - Đăng nhập đúng tự động xóa sạch bộ đếm lỗi.
 */
@Injectable()
export class AuthRateLimiterService {
  private readonly buckets = new Map<string, AttemptBucket>();
  private readonly maxFailures = 5;
  private readonly windowMs = 5 * 60 * 1000;
  private readonly lockoutMs = 5 * 60 * 1000;

  assertNotLocked(key: string): void {
    const normalizedKey = key.trim().toLowerCase();
    const bucket = this.buckets.get(normalizedKey);
    if (!bucket) return;

    const now = Date.now();
    if (bucket.lockedUntil > now) {
      const retrySeconds = Math.ceil((bucket.lockedUntil - now) / 1000);
      throw new HttpException(
        `Tài khoản đang tạm khóa chống dò mật khẩu do nhập sai quá ${this.maxFailures} lần. Vui lòng thử lại sau ${retrySeconds} giây.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (now - bucket.windowStartedAt > this.windowMs) {
      this.buckets.delete(normalizedKey);
    }
  }

  recordFailure(key: string): void {
    const normalizedKey = key.trim().toLowerCase();
    const now = Date.now();
    const existing = this.buckets.get(normalizedKey);

    if (!existing || now - existing.windowStartedAt > this.windowMs) {
      this.buckets.set(normalizedKey, {
        failedCount: 1,
        windowStartedAt: now,
        lockedUntil: 0,
      });
      return;
    }

    existing.failedCount += 1;
    if (existing.failedCount >= this.maxFailures) {
      existing.lockedUntil = now + this.lockoutMs;
    }
  }

  reset(key: string): void {
    this.buckets.delete(key.trim().toLowerCase());
  }
}
