import {
  BadRequestException,
  Injectable,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { createHash, randomBytes, scryptSync } from 'node:crypto';
import type { DataSource } from 'typeorm';
import { PublicAuthPasswordResetRequestSchema } from '../reset-dto/public-auth-password-reset-request.dto.ts';

interface DbOtpRow {
  id: string;
  user_id: string;
  attempt_count: number;
  max_attempts: number;
}

@Injectable()
export class PublicAuthPasswordResetService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource?: DataSource,
  ) {}

  private static hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  async resetPassword(rawInput: unknown, idempotencyKey?: string) {
    const parsed = PublicAuthPasswordResetRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.message);
    }

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ServiceUnavailableException('AUTH.DATABASE_UNAVAILABLE');
    }

    const digest = createHash('sha256').update(parsed.data.otp).digest('hex');
    const newPasswordHash = PublicAuthPasswordResetService.hashPassword(parsed.data.newPassword);

    return this.dataSource.transaction(async (manager) => {
      const otps = (await manager.query(
        `SELECT id::text AS id, user_id::text AS user_id, attempt_count, max_attempts
         FROM public.password_reset_otps
         WHERE otp_digest = $1
           AND consumed_at IS NULL
           AND revoked_at IS NULL
           AND expires_at > clock_timestamp()
         LIMIT 1`,
        [digest],
      )) as DbOtpRow[];

      const record = otps[0];
      if (!record) {
        throw new UnauthorizedException('AUTH.OTP_INVALID_OR_EXPIRED');
      }

      if (record.attempt_count >= record.max_attempts) {
        throw new UnauthorizedException('AUTH.OTP_ATTEMPTS_EXCEEDED');
      }

      const consumed = (await manager.query(
        `UPDATE public.password_reset_otps
         SET consumed_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
         WHERE id = $1::uuid
           AND consumed_at IS NULL
           AND revoked_at IS NULL
           AND expires_at > clock_timestamp()
         RETURNING id::text AS id`,
        [record.id],
      )) as Array<{ id: string }>;

      if (!consumed[0]) {
        throw new UnauthorizedException('AUTH.OTP_INVALID_OR_EXPIRED');
      }

      await manager.query(
        `UPDATE public.users
         SET password_hash = $2, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1::uuid AND deleted_at IS NULL`,
        [record.user_id, newPasswordHash],
      );

      await manager.query(
        `UPDATE public.user_sessions
         SET revoked_at = clock_timestamp(), status = 'REVOKED', revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $1::uuid AND revoked_at IS NULL AND deleted_at IS NULL`,
        [record.user_id],
      );

      return {
        success: true,
        message: 'AUTH.PASSWORD_RESET_SUCCESS',
        data: {
          userId: record.user_id,
          sessionsRevoked: true,
          idempotencyKey: idempotencyKey ?? null,
        },
      };
    });
  }
}
