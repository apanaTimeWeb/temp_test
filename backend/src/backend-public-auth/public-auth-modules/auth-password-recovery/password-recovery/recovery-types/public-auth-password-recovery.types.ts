// RESPONSIBILITY: Isolated repository and idempotency types for password recovery (ISSUE-070).
// FLOW: Password recovery services & repositories -> public-auth-password-recovery.types.ts
export interface IssueRecoveryOtpInput {
  readonly otpId: string;
  readonly userId: string;
  readonly channel: 'EMAIL' | 'PHONE';
  readonly otpDigest: string;
  readonly maxAttempts: number;
  readonly expiresAtIso: string;
  readonly idempotencyKeyDigest: string | null;
}

export interface RecoveryIdempotencyRecord {
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
  readonly responseStatus: number | null;
  readonly responsePayload: unknown;
}
