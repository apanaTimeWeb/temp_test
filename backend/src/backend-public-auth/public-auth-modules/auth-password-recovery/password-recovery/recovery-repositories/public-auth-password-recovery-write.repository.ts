// RESPONSIBILITY: Write repository for password recovery OTP revocation and issuance (Rule 7, 99).
// FLOW: Service -> PublicAuthPasswordRecoveryWriteRepository -> Master PostgreSQL
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';

export interface IssueRecoveryOtpInput {
  readonly userId: string;
  readonly channel: 'EMAIL' | 'PHONE';
  readonly otpDigest: string;
  readonly maxAttempts: number;
  readonly expiresAtIso: string;
  readonly idempotencyKeyDigest: string | null;
}

@Injectable()
export class PublicAuthPasswordRecoveryWriteRepository {
  async revokeActiveOtps(manager: EntityManager, userId: string): Promise<void> {
    await manager.query(
      `UPDATE public.password_reset_otps
       SET revoked_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $1::uuid AND consumed_at IS NULL AND revoked_at IS NULL`,
      [userId],
    );
  }

  async issueOtp(manager: EntityManager, input: IssueRecoveryOtpInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.password_reset_otps
        (id, user_id, identity_channel, otp_digest, attempt_count, max_attempts, expires_at, idempotency_key_digest)
       VALUES ($1::uuid, $2::uuid, $3, $4, 0, $5, $6::timestamptz, $7)`,
      [
        randomUUID(),
        input.userId,
        input.channel,
        input.otpDigest,
        input.maxAttempts,
        input.expiresAtIso,
        input.idempotencyKeyDigest,
      ],
    );
  }
}
