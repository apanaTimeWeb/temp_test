// RESPONSIBILITY: Isolated repository and idempotency types for password reset (Rule 4, Rule 115).
// FLOW: Password reset services & repositories -> public-auth-password-reset.types.ts

/** Cached replay record read from `public.idempotency_keys` for `POST:/auth/reset-password`. */
export interface ResetIdempotencyRecord {
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
  readonly responseStatus: number | null;
  readonly responsePayload: unknown;
}

/** Input for appending a durable password reset / session revocation event to `public.outbox_events`. */
export interface ResetOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

/** Input for persisting a payload-bound idempotency record for `POST:/auth/reset-password`. */
export interface SaveResetIdempotencyInput {
  readonly idempotencyKey: string;
  readonly actorId: string;
  readonly requestFingerprint: string;
  readonly responseStatus: number;
  readonly responsePayload: unknown;
}

/** Input for appending a PII-safe record to `public.audit_logs`. */
export interface InsertResetAuditInput {
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId?: string;
  readonly detail: string;
  readonly newValue: Record<string, unknown>;
}
