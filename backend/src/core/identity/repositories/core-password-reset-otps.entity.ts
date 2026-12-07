// RESPONSIBILITY: MASTER_DB persistence schema for password_reset_otps; owned exclusively by platform identity.
import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMutableEntity } from '../../entities/base-mutable.entity.js';

/**
 * MASTER_DB persistence schema for password_reset_otps; owned exclusively by platform identity.
 * Maps persistence table `password_reset_otps`.
 */
@Entity('password_reset_otps')
@Check('CHK_password_reset_otps_channel', "identity_channel IN ('EMAIL','PHONE')")
@Check('CHK_password_reset_otps_attempts', 'attempt_count >= 0 AND max_attempts > 0 AND attempt_count <= max_attempts')
@Check('CHK_password_reset_otps_expiry', 'expires_at > created_at')
@Check('CHK_password_reset_otps_consumed_window', 'consumed_at IS NULL OR (consumed_at >= created_at AND consumed_at <= expires_at)')
@Check('CHK_password_reset_otps_revoked_window', 'revoked_at IS NULL OR revoked_at >= created_at')
@Check('CHK_password_reset_otps_state_mutex', 'NOT (consumed_at IS NOT NULL AND revoked_at IS NOT NULL)')
@Index('IDX_password_reset_otps_user_id', ['userId'])
@Index('IDX_password_reset_otps_expires_at', ['expiresAt'])
@Index('UQ_password_reset_otps_active_digest', ['otpDigest'], {
  unique: true,
  where: 'consumed_at IS NULL AND revoked_at IS NULL',
})
export class CorePasswordResetOtpEntity extends BaseMutableEntity {
  @Column({ name: 'user_id', type: 'uuid', nullable: false, comment: 'Target user id for password reset OTP.' })
  declare userId: string;

  @Column({ name: 'identity_channel', type: 'text', nullable: false, comment: 'Delivery channel: EMAIL or PHONE.' })
  declare identityChannel: string;

  @Column({ name: 'otp_digest', type: 'text', nullable: false, select: false, comment: 'SHA-256/HMAC digest of 6-digit OTP (excluded from default projections).' })
  declare otpDigest: string;

  @Column({ name: 'attempt_count', type: 'int', nullable: false, default: 0, comment: 'Failed OTP verification attempts.' })
  declare attemptCount: number;

  @Column({ name: 'max_attempts', type: 'int', nullable: false, default: 5, comment: 'Maximum allowed verification attempts before lockout.' })
  declare maxAttempts: number;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: false, comment: 'OTP expiration instant.' })
  declare expiresAt: Date;

  @Column({ name: 'consumed_at', type: 'timestamptz', nullable: true, comment: 'Instant when OTP was successfully consumed.' })
  declare consumedAt: Date | null;

  @Column({ name: 'revoked_at', type: 'timestamptz', nullable: true, comment: 'Instant when OTP was superseded or revoked.' })
  declare revokedAt: Date | null;

  @Column({ name: 'requested_ip', type: 'inet', nullable: true, select: false, comment: 'Requester IP address (excluded from default projections).' })
  declare requestedIp: string | null;

  @Column({ name: 'idempotency_key_digest', type: 'text', nullable: true, select: false, comment: 'Idempotency key digest for recovery request deduplication.' })
  declare idempotencyKeyDigest: string | null;

  @ManyToOne('CoreUsersEntity', { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_password_reset_otps_users_user_id' })
  declare userIdRelation: unknown;
}
