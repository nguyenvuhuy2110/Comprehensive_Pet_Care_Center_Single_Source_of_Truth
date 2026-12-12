import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '@pawfect/shared';
import { createHmac, timingSafeEqual } from 'crypto';

export interface JwtClaims {
  sub: string;
  phone: string;
  role: UserRole;
  branchId?: string | null;
  tokenType: 'access' | 'refresh';
  iat: number;
  exp: number;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

@Injectable()
export class JwtTokenService {
  constructor(private readonly config: ConfigService) {}

  signAccessToken(user: {
    id: string;
    phone: string;
    role: UserRole;
    branchId?: string | null;
  }): string {
    const secret = this.config.get<string>('JWT_ACCESS_SECRET', 'pawfect-dev-access-secret');
    return this.sign(
      {
        sub: user.id,
        phone: user.phone,
        role: user.role,
        branchId: user.branchId ?? null,
        tokenType: 'access',
      },
      secret,
      24 * 60 * 60, // 1 ngày
    );
  }

  signRefreshToken(user: {
    id: string;
    phone: string;
    role: UserRole;
    branchId?: string | null;
  }): string {
    const secret = this.config.get<string>('JWT_REFRESH_SECRET', 'pawfect-dev-refresh-secret');
    return this.sign(
      {
        sub: user.id,
        phone: user.phone,
        role: user.role,
        branchId: user.branchId ?? null,
        tokenType: 'refresh',
      },
      secret,
      30 * 24 * 60 * 60, // 30 ngày
    );
  }

  verifyAccessToken(token: string): JwtClaims {
    const secret = this.config.get<string>('JWT_ACCESS_SECRET', 'pawfect-dev-access-secret');
    const claims = this.verify(token, secret);
    if (claims.tokenType !== 'access') {
      throw new UnauthorizedException('Loại token không hợp lệ');
    }
    return claims;
  }

  verifyRefreshToken(token: string): JwtClaims {
    const secret = this.config.get<string>('JWT_REFRESH_SECRET', 'pawfect-dev-refresh-secret');
    const claims = this.verify(token, secret);
    if (claims.tokenType !== 'refresh') {
      throw new UnauthorizedException('Refresh token không hợp lệ');
    }
    return claims;
  }

  private sign(
    payload: Omit<JwtClaims, 'iat' | 'exp'>,
    secret: string,
    ttlSeconds: number,
  ): string {
    const now = Math.floor(Date.now() / 1000);
    const fullPayload: JwtClaims = {
      ...payload,
      iat: now,
      exp: now + ttlSeconds,
    };
    const headerSegment = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payloadSegment = base64UrlEncode(JSON.stringify(fullPayload));
    const signingInput = `${headerSegment}.${payloadSegment}`;
    const signature = base64UrlEncode(createHmac('sha256', secret).update(signingInput).digest());
    return `${signingInput}.${signature}`;
  }

  private verify(token: string, secret: string): JwtClaims {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException('Định dạng token không hợp lệ');
    }
    const [headerSeg, payloadSeg, sigSeg] = parts;
    const signingInput = `${headerSeg}.${payloadSeg}`;
    const expectedSig = base64UrlEncode(createHmac('sha256', secret).update(signingInput).digest());

    const a = Buffer.from(sigSeg, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Chữ ký xác thực không hợp lệ');
    }

    const claims = JSON.parse(base64UrlDecode(payloadSeg)) as JwtClaims;
    const now = Math.floor(Date.now() / 1000);
    if (!claims.exp || claims.exp <= now) {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
    }
    return claims;
  }
}
