// RESPONSIBILITY: Pure domain models for password reset (Rule 89, Rule 115).
// FLOW: Mapper -> Domain -> Service

/** Framework-free domain projection of an active `public.password_reset_otps` challenge. */
export interface PublicAuthPasswordResetOtpDomain {
  readonly id: string;
  readonly userId: string;
  readonly attemptCount: number;
  readonly maxAttempts: number;
}

/** Result returned after atomic OTP consumption, password update, and session revocation. */
export interface PublicAuthPasswordResetResultDomain {
  readonly userId: string;
  readonly sessionsRevoked: boolean;
  readonly idempotencyKey: string | null;
}
