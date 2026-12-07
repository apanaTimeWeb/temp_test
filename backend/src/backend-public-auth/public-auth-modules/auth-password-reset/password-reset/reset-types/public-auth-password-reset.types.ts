// RESPONSIBILITY: Isolated repository and idempotency types for password reset (ISSUE-109).
// FLOW: Password reset services & repositories -> public-auth-password-reset.types.ts
export interface ResetIdempotencyRecord {
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
  readonly responseStatus: number | null;
  readonly responsePayload: unknown;
}

export interface ResetOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}
