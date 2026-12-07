import {
  BadRequestException,
  Injectable,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { createHash, randomInt, randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import { PublicAuthPasswordRecoveryRequestSchema } from '../recovery-dto/public-auth-password-recovery-request.dto.ts';

@Injectable()
export class PublicAuthPasswordRecoveryService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource?: DataSource,
  ) {}

  async requestRecovery(rawInput: unknown, idempotencyKey?: string) {
    const parsed = PublicAuthPasswordRecoveryRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.message);
    }

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ServiceUnavailableException('AUTH.DATABASE_UNAVAILABLE');
    }

    const rawIdentity = parsed.data.identity.trim();
    const normalizedEmail = rawIdentity.toLowerCase();
    const normalizedPhone = rawIdentity.replace(/\s+/g, '');
    const idempotencyDigest = idempotencyKey?.trim()
      ? createHash('sha256').update(idempotencyKey.trim()).digest('hex')
      : null;

    await this.dataSource.transaction(async (manager) => {
      const users = (await manager.query(
        `SELECT id::text AS id,
                CASE WHEN lower(btrim(email)) = $1 THEN 'EMAIL' ELSE 'PHONE' END AS channel
         FROM public.users
         WHERE deleted_at IS NULL
           AND (lower(btrim(email)) = $1 OR regexp_replace(btrim(COALESCE(phone, '')), '\\s+', '', 'g') = $2)
         LIMIT 1`,
        [normalizedEmail, normalizedPhone],
      )) as Array<{ id: string; channel: 'EMAIL' | 'PHONE' }>;

      const match = users[0];
      if (match) {
        await manager.query(
          `UPDATE public.password_reset_otps
           SET revoked_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
           WHERE user_id = $1::uuid AND consumed_at IS NULL AND revoked_at IS NULL`,
          [match.id],
        );

        const otp = String(randomInt(100000, 1000000));
        const otpDigest = createHash('sha256').update(otp).digest('hex');
        const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();

        await manager.query(
          `INSERT INTO public.password_reset_otps
            (id, user_id, identity_channel, otp_digest, attempt_count, max_attempts, expires_at, idempotency_key_digest)
           VALUES ($1::uuid, $2::uuid, $3, $4, 0, 5, $5::timestamptz, $6)`,
          [randomUUID(), match.id, match.channel, otpDigest, expiresAt, idempotencyDigest],
        );
      }
    });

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
}
