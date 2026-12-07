// RESPONSIBILITY: Pure domain models for password reset (Rule 89).
// FLOW: Mapper -> Domain -> Service
export interface PublicAuthPasswordResetOtpDomain {
  readonly id: string;
  readonly userId: string;
  readonly attemptCount: number;
  readonly maxAttempts: number;
}

export interface PublicAuthPasswordResetResultDomain {
  readonly userId: string;
  readonly sessionsRevoked: boolean;
  readonly idempotencyKey: string | null;
}
