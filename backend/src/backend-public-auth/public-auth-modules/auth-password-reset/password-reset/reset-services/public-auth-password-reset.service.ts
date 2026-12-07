import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, scryptSync } from 'node:crypto';
import { PublicAuthPasswordResetRequestSchema } from '../reset-dto/public-auth-password-reset-request.dto.ts';

export interface ActiveOtpState {
  readonly id: string;
  readonly userId: string;
  readonly otpDigest: string;
  readonly expiresAtMs: number;
  consumedAtMs: number | null;
  revokedAtMs: number | null;
  attemptCount: number;
  readonly maxAttempts: number;
}

@Injectable()
export class PublicAuthPasswordResetService {
  private readonly otps = new Map<string, ActiveOtpState>();
  private readonly revokedSessionUsers: string[] = [];

  seedOtp(input: { id: string; userId: string; otp: string; expiresAtMs: number; maxAttempts?: number }): void {
    const otpDigest = createHash('sha256').update(input.otp).digest('hex');
    this.otps.set(otpDigest, {
      id: input.id,
      userId: input.userId,
      otpDigest,
      expiresAtMs: input.expiresAtMs,
      consumedAtMs: null,
      revokedAtMs: null,
      attemptCount: 0,
      maxAttempts: input.maxAttempts ?? 5,
    });
  }

  resetPassword(rawInput: unknown, idempotencyKey?: string) {
    const parsed = PublicAuthPasswordResetRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.message);
    }

    const digest = createHash('sha256').update(parsed.data.otp).digest('hex');
    const record = this.otps.get(digest);
    const now = Date.now();

    if (!record || record.consumedAtMs !== null || record.revokedAtMs !== null || record.expiresAtMs <= now) {
      throw new UnauthorizedException('AUTH.OTP_INVALID_OR_EXPIRED');
    }
    if (record.attemptCount >= record.maxAttempts) {
      throw new UnauthorizedException('AUTH.OTP_ATTEMPTS_EXCEEDED');
    }

    record.consumedAtMs = now;
    const salt = randomBytes(16).toString('hex');
    scryptSync(parsed.data.newPassword, salt, 64);
    this.revokedSessionUsers.push(record.userId);

    return {
      success: true,
      message: 'AUTH.PASSWORD_RESET_SUCCESS',
      data: {
        userId: record.userId,
        sessionsRevoked: true,
        idempotencyKey: idempotencyKey ?? null,
      },
    };
  }

  getRevokedSessionUsers(): readonly string[] {
    return this.revokedSessionUsers;
  }
}
