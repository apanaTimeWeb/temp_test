import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { PublicAuthSignInRequestSchema } from '../sign-in-dto/public-auth-sign-in-request.dto.ts';

export interface SignInUserRecord {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly passwordHash: string;
  readonly status: 'ACTIVE' | 'LOCKED' | 'SUSPENDED';
  readonly assignedRoles: readonly string[];
}

export interface SignInSessionRecord {
  readonly sessionId: string;
  readonly userId: string;
  readonly sessionTokenHash: string;
  readonly roleContext: string;
  readonly expiresAt: string;
}

@Injectable()
export class PublicAuthSignInService {
  private readonly users = new Map<string, SignInUserRecord>();
  private readonly sessions = new Map<string, SignInSessionRecord>();
  private readonly attempts: Array<{ email: string; status: 'SUCCESS' | 'FAILED'; reason?: string }> = [];

  seedUser(user: SignInUserRecord): void {
    this.users.set(user.email.toLowerCase(), user);
  }

  static hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  static verifyPassword(password: string, storedHash: string): boolean {
    const [salt, expectedHex] = storedHash.split(':');
    if (!salt || !expectedHex) return false;
    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  login(rawInput: unknown, idempotencyKey?: string) {
    const parsed = PublicAuthSignInRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.message);
    }

    const emailKey = parsed.data.email.trim().toLowerCase();
    const user = this.users.get(emailKey);
    if (!user || !PublicAuthSignInService.verifyPassword(parsed.data.password, user.passwordHash)) {
      this.attempts.push({ email: emailKey, status: 'FAILED', reason: 'INVALID_CREDENTIALS' });
      throw new UnauthorizedException('AUTH.INVALID_CREDENTIALS');
    }

    if (user.status !== 'ACTIVE') {
      this.attempts.push({ email: emailKey, status: 'FAILED', reason: `ACCOUNT_${user.status}` });
      throw new ForbiddenException(`AUTH.ACCOUNT_${user.status}`);
    }

    // Role selector is navigation context only; server verifies authoritative assignedRoles.
    if (!user.assignedRoles.includes(parsed.data.role)) {
      this.attempts.push({ email: emailKey, status: 'FAILED', reason: 'ROLE_NOT_ASSIGNED' });
      throw new ForbiddenException('AUTH.ROLE_NOT_ASSIGNED');
    }

    const rawToken = randomBytes(32).toString('hex');
    const sessionTokenHash = createHash('sha256').update(rawToken).digest('hex');
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + 8 * 3600_000).toISOString();

    this.sessions.set(sessionId, {
      sessionId,
      userId: user.id,
      sessionTokenHash,
      roleContext: parsed.data.role,
      expiresAt,
    });
    this.attempts.push({ email: emailKey, status: 'SUCCESS' });

    return {
      success: true,
      message: 'AUTH.SIGN_IN_SUCCESS',
      data: {
        sessionId,
        userId: user.id,
        email: user.email,
        displayName: user.displayName,
        role: parsed.data.role,
        expiresAt,
        idempotencyKey: idempotencyKey ?? null,
      },
    };
  }

  getAttempts() {
    return this.attempts;
  }
}
