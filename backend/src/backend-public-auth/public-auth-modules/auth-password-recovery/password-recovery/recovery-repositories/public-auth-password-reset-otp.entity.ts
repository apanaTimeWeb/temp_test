// RESPONSIBILITY: MASTER_DB TypeORM entity for `public.password_reset_otps`; owned by auth-password-recovery.
// FLOW: PublicAuthPasswordRecoveryMapper -> PublicAuthPasswordResetOtpEntity -> PostgreSQL password_reset_otps

import { Check, Column, Entity, Index } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Authoritative MASTER_DB entity for hashed one-time password recovery tokens.
 * Same-DB foreign key `FK_password_reset_otps_users_user_id` targets `public.users(id)` (`ON DELETE RESTRICT`)
 * and is declared in migration `1796600000002-PublicAuthPasswordRecovery-CreateOtpsTable.ts`.
 */
@Entity('password_reset_otps')
@Check('CHK_password_reset_otps_attempts', 'attempt_count >= 0 AND max_attempts > 0')
@Check('CHK_password_reset_otps_channel', "identity_channel IN ('EMAIL','PHONE')")
@Index('IDX_password_reset_otps_user_id', ['userId'])
@Index('IDX_password_reset_otps_active_digest', ['otpDigest'], { where: 'consumed_at IS NULL AND revoked_at IS NULL' })
export class PublicAuthPasswordResetOtpEntity extends BaseMasterEntity {
  /** Same-DB FK referencing `public.users(id)`. */
  @Column({ name: 'user_id', type: 'uuid', nullable: false, comment: 'FK to public.users.id (ON DELETE RESTRICT).' })
  declare userId: string;

  /** Delivery channel (`EMAIL` or `PHONE`) constrained by `CHK_password_reset_otps_channel`. */
  @Column({ name: 'identity_channel', type: 'text', nullable: false, comment: 'EMAIL | PHONE.' })
  declare identityChannel: 'EMAIL' | 'PHONE';

  /** SHA-256 hex digest of the 6-digit OTP; plaintext OTP is never persisted. */
  @Column({ name: 'otp_digest', type: 'text', nullable: false, comment: 'SHA-256 hex digest of OTP.' })
  declare otpDigest: string;

  /** Failed verification attempt counter (`>= 0`). */
  @Column({ name: 'attempt_count', type: 'int', nullable: false, default: 0, comment: 'Failed OTP verification attempts.' })
  declare attemptCount: number;

  /** Maximum verification attempts allowed (`> 0`). */
  @Column({ name: 'max_attempts', type: 'int', nullable: false, comment: 'Maximum allowed OTP verification attempts.' })
  declare maxAttempts: number;

  /** UTC expiration timestamp for this OTP. */
  @Column({ name: 'expires_at', type: 'timestamptz', nullable: false, comment: 'UTC expiry timestamp.' })
  declare expiresAt: Date;

  /** UTC timestamp when OTP was successfully consumed by password reset. */
  @Column({ name: 'consumed_at', type: 'timestamptz', nullable: true, comment: 'Set once consumed.' })
  declare consumedAt: Date | null;

  /** UTC timestamp when OTP was superseded/revoked by a newer recovery request. */
  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true, comment: 'Set when revoked/superseded.' })
  declare revokedAt: Date | null;

  /** Optional SHA-256 digest of the client `Idempotency-Key` header. */
  @Column({ name: 'idempotency_key_digest', type: 'text', nullable: true, comment: 'SHA-256 digest of idempotency key.' })
  declare idempotencyKeyDigest: string | null;
}
