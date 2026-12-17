// RESPONSIBILITY: Isolated domain/repository/rate-tier types for public auth sign-in (ISSUE-013).
// FLOW: Sign-in services, repositories, and controllers -> public-auth-sign-in.types.ts
export interface CreateSignInSessionInput {
  readonly sessionId: string;
  readonly userId: string;
  readonly expiresAtIso: string;
  readonly sessionTokenHash: string;
}

export interface RotateSessionTokenInput {
  readonly sessionId: string;
  readonly userId: string;
  readonly newSessionTokenHash: string;
  readonly newExpiresAtIso: string;
}

export interface ActiveSessionLookupRecord {
  readonly sessionId: string;
  readonly userId: string;
  readonly sessionStatus: string;
  readonly revokedAt: Date | string | null;
  readonly expiresAt: Date | string | null;
  readonly sessionTokenHash: string | null;
  readonly revision: number;
  readonly email: string;
  readonly displayName: string;
  readonly userStatus: string;
  readonly isTemporaryPassword: boolean;
}

export interface RecordSignInAttemptInput {
  readonly userId: string | null;
  readonly status: 'SUCCESS' | 'FAILED';
  readonly failureReason: string | null;
}

export interface SignInIdempotencyRecord {
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
  readonly status: string;
  readonly responseStatus: number | null;
  readonly responsePayload: unknown;
}

export interface SignInOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}
