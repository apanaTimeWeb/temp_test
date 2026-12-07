import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash, randomInt } from 'node:crypto';
import { PublicAuthPasswordRecoveryRequestSchema } from '../recovery-dto/public-auth-password-recovery-request.dto.ts';

export interface IssuedOtpRecord {
  readonly userId: string;
  readonly identityChannel: 'EMAIL' | 'PHONE';
  readonly otpDigest: string;
  readonly expiresAt: string;
}

@Injectable()
export class PublicAuthPasswordRecoveryService {
  private readonly knownUsers = new Map<string, { userId: string; channel: 'EMAIL' | 'PHONE' }>();
  private readonly issuedOtps: IssuedOtpRecord[] = [];

  seedIdentity(identity: string, userId: string, channel: 'EMAIL' | 'PHONE'): void {
    this.knownUsers.set(identity.trim().toLowerCase(), { userId, channel });
  }

  requestRecovery(rawInput: unknown, idempotencyKey?: string) {
    const parsed = PublicAuthPasswordRecoveryRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.message);
    }

    const normalized = parsed.data.identity.trim().toLowerCase();
    const match = this.knownUsers.get(normalized);

    if (match) {
      const otp = String(randomInt(100000, 1000000));
      const otpDigest = createHash('sha256').update(otp).digest('hex');
      this.issuedOtps.push({
        userId: match.userId,
        identityChannel: match.channel,
        otpDigest,
        expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      });
    }

    // Never reveal whether the identity exists in MASTER_DB.
    return {
      success: true,
      message: 'AUTH.PASSWORD_RECOVERY_ACCEPTED',
      data: {
        accepted: true,
        idempotencyKey: idempotencyKey ?? null,
      },
    };
  }

  getIssuedOtpCount(): number {
    return this.issuedOtps.length;
  }
}
