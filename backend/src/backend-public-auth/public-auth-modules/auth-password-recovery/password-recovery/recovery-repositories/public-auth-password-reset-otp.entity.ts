// RESPONSIBILITY: MASTER_DB TypeORM entity for `public.password_reset_otps`; owned by auth-password-recovery.
// FLOW: PublicAuthPasswordRecoveryMapper -> PublicAuthPasswordResetOtpEntity -> PostgreSQL password_reset_otps

import { Check, Column, Entity, Index } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

@Entity('password_reset_otps')
@Check('CHK_password_reset_otps_attempts', 'attempt_count >= 0 AND max_attempts > 0')
@Check('CHK_password_reset_otps_channel', "identity_channel IN ('EMAIL','PHONE')")
@Index('IDX_password_reset_otps_user_id', ['userId'])
@Index('IDX_password_reset_otps_active_digest', ['otpDigest'], { where: 'consumed_at IS NULL AND revoked_at IS NULL' })
export class PublicAuthPasswordResetOtpEntity extends BaseMasterEntity {
  @Column({ name: 'user_id', type: 'uuid', nullable: false })
  declare userId: string;

  @Column({ name: 'identity_channel', type: 'text', nullable: false })
  declare identityChannel: string;

  @Column({ name: 'otp_digest', type: 'text', nullable: false })
  declare otpDigest: string;

  @Column({ name: 'attempt_count', type: 'int', nullable: false, default: 0 })
  declare attemptCount: number;

  @Column({ name: 'max_attempts', type: 'int', nullable: false })
  declare maxAttempts: number;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: false })
  declare expiresAt: Date;

  @Column({ name: 'consumed_at', type: 'timestamptz', nullable: true })
  declare consumedAt: Date | null;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true })
  declare revokedAt: Date | null;

  @Column({ name: 'idempotency_key_digest', type: 'text', nullable: true })
  declare idempotencyKeyDigest: string | null;
}
