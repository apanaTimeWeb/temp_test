// RESPONSIBILITY: Isolated repository and idempotency types for password recovery (Rule 4, Rule 115).
// FLOW: Password recovery services & repositories -> public-auth-password-recovery.types.ts

/** Persistence input for inserting a SHA-256 hashed OTP into `public.password_reset_otps`. */
export interface IssueRecoveryOtpInput {
  readonly otpId: string;
  readonly userId: string;
  readonly channel: 'EMAIL' | 'PHONE';
  readonly otpDigest: string;
  readonly maxAttempts: number;
  readonly expiresAtIso: string;
  readonly idempotencyKeyDigest: string | null;
}

/** Cached replay record read from `public.idempotency_keys` for `POST:/auth/forgot-password`. */
export interface RecoveryIdempotencyRecord {
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
  readonly responseStatus: number | null;
  readonly responsePayload: unknown;
}

/** Input for persisting a payload-bound idempotency record (`actorId` is `null` for unmatched accounts). */
export interface SaveRecoveryIdempotencyInput {
  readonly idempotencyKey: string;
  readonly actorId: string | null;
  readonly requestFingerprint: string;
  readonly responseStatus: number;
  readonly responsePayload: unknown;
}

/** Input for appending a durable OTP delivery handoff event to `public.outbox_events`. */
export interface InsertRecoveryOutboxInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

/** Input for appending a PII-safe record to `public.audit_logs`. */
export interface InsertRecoveryAuditInput {
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId?: string;
  readonly detail: string;
  readonly newValue: Record<string, unknown>;
}
