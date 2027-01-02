// RESPONSIBILITY: Isolated domain/repository/execution types for public auth sign-in (ISSUE-013).
// FLOW: Sign-in services, repositories, and controllers -> public-auth-sign-in.types.ts

/** Input record for inserting a new persistent session in `public.user_sessions`. */
export interface CreateSignInSessionInput {
  readonly sessionId: string;
  readonly userId: string;
  readonly expiresAtIso: string;
  readonly sessionTokenHash: string;
  readonly ipAddress?: string | null;
  readonly device?: string | null;
  readonly browser?: string | null;
  readonly location?: string | null;
}

/** Input record for rotating a refresh token hash inside `public.user_sessions`. */
export interface RotateSessionTokenInput {
  readonly sessionId: string;
  readonly userId: string;
  readonly newSessionTokenHash: string;
  readonly newExpiresAtIso: string;
}

/** Locked session + user candidate row read during refresh token verification. */
export interface ActiveSessionLookupRecord {
  readonly sessionId: string;
  readonly userId: string;
  readonly sessionStatus: string;
  readonly revokedAt: Date | string | null;
  readonly startedAt?: Date | string | null;
  readonly lastSeenAt?: Date | string | null;
  readonly createdAt?: Date | string | null;
  readonly expiresAt: Date | string | null;
  readonly sessionTokenHash: string | null;
  readonly revision: number;
  readonly email: string;
  readonly displayName: string;
  readonly userStatus: string;
  readonly isTemporaryPassword: boolean;
}

/** Input record for appending an immutable login attempt in `public.user_login_attempts`. */
export interface RecordSignInAttemptInput {
  readonly userId: string | null;
  readonly libraryId?: string | null;
  readonly attemptedEmailMasked?: string | null;
  readonly status: 'SUCCESS' | 'FAILED';
  readonly failureReason: string | null;
  readonly ipAddress?: string | null;
  readonly device?: string | null;
  readonly browser?: string | null;
  readonly location?: string | null;
}

/** Stored idempotency row read from `public.idempotency_keys` (Rule 103). */
export interface SignInIdempotencyRecord {
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
  readonly status: string;
  readonly responseStatus: number | null;
  readonly responsePayload: unknown;
}

/** Input record for appending a durable domain event to `public.outbox_events` (Rule 50). */
export interface SignInOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

/** Input record for appending an immutable audit trail entry to `public.audit_logs` (Rule 30). */
export interface SignInAuditLogInput {
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly detail: string;
  readonly newValue: Record<string, unknown>;
  readonly requestId?: string | null;
}

/** Optional per-request execution hooks passed from controller to service. */
export interface SignInExecutionOptions {
  readonly requestId?: string;
  readonly ipAddress?: string;
  readonly userAgent?: string;
  readonly location?: string | null;
  readonly headers?: Readonly<Record<string, string | string[] | undefined>>;
  readonly onReplay?: () => void;
}
