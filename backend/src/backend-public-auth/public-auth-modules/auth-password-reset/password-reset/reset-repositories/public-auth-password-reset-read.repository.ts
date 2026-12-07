// RESPONSIBILITY: Read repository for password reset OTP lookup (Rule 7, 39A).
// FLOW: Service -> PublicAuthPasswordResetReadRepository -> Master PostgreSQL
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { PublicAuthPasswordResetOtpDomain } from '../reset-domain/public-auth-password-reset.domain.ts';
import {
  PublicAuthPasswordResetMapper,
  type PublicAuthPasswordResetOtpDbRow,
} from '../reset-mappers/public-auth-password-reset.mapper.ts';

@Injectable()
export class PublicAuthPasswordResetReadRepository {
  constructor(private readonly mapper: PublicAuthPasswordResetMapper = new PublicAuthPasswordResetMapper()) {}

  async findActiveOtpByDigest(manager: EntityManager, digest: string): Promise<PublicAuthPasswordResetOtpDomain | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, user_id::text AS user_id, attempt_count, max_attempts
       FROM public.password_reset_otps
       WHERE otp_digest = $1
         AND consumed_at IS NULL
         AND revoked_at IS NULL
         AND expires_at > clock_timestamp()
       LIMIT 1`,
      [digest],
    )) as PublicAuthPasswordResetOtpDbRow[];

    return rows[0] ? this.mapper.toOtpDomain(rows[0]) : null;
  }
}
