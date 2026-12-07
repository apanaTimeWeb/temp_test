// RESPONSIBILITY: Write repository for atomic OTP consumption, password hash update, and session revocation (Rule 7, 99).
// FLOW: Service -> PublicAuthPasswordResetWriteRepository -> Master PostgreSQL
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';

@Injectable()
export class PublicAuthPasswordResetWriteRepository {
  async consumeOtp(manager: EntityManager, otpId: string): Promise<boolean> {
    const consumed = (await manager.query(
      `UPDATE public.password_reset_otps
       SET consumed_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
       WHERE id = $1::uuid
         AND consumed_at IS NULL
         AND revoked_at IS NULL
         AND expires_at > clock_timestamp()
       RETURNING id::text AS id`,
      [otpId],
    )) as Array<{ id: string }>;
    return Boolean(consumed[0]);
  }

  async updateUserPassword(manager: EntityManager, userId: string, newPasswordHash: string): Promise<void> {
    await manager.query(
      `UPDATE public.users
       SET password_hash = $2, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1::uuid AND deleted_at IS NULL`,
      [userId, newPasswordHash],
    );
  }

  async revokeAllActiveSessions(manager: EntityManager, userId: string): Promise<void> {
    await manager.query(
      `UPDATE public.user_sessions
       SET revoked_at = clock_timestamp(), status = 'REVOKED', revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $1::uuid AND revoked_at IS NULL AND deleted_at IS NULL`,
      [userId],
    );
  }
}
