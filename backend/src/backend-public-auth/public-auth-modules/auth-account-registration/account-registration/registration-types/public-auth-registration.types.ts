// RESPONSIBILITY: Isolated repository and idempotency types for account registration (Rule 4, Rule 115).
// FLOW: Account registration services & repositories -> public-auth-registration.types.ts

/** Persistence input for inserting a new owner row into `public.users`. */
export interface CreateRegistrationUserInput {
  readonly userId: string;
  readonly ownerName: string;
  readonly email: string;
  readonly phone: string;
  readonly passwordHash: string;
}

/** Persistence input for inserting a new row into `public.public_auth_registrations`. */
export interface CreateRegistrationRecordInput {
  readonly registrationId: string;
  readonly userId: string;
  readonly ownerName: string;
  readonly libraryName: string;
  readonly email: string;
  readonly phone: string;
  readonly idempotencyKey: string;
}

/** Cached replay record read from `public.idempotency_keys` for `POST:/auth/signup`. */
export interface RegistrationIdempotencyRecord {
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
  readonly responseStatus: number | null;
  readonly responsePayload: unknown;
}

/** Input for persisting a payload-bound idempotency record inside the signup transaction. */
export interface SaveRegistrationIdempotencyInput {
  readonly idempotencyKey: string;
  readonly actorId: string;
  readonly requestFingerprint: string;
  readonly responseStatus: number;
  readonly responsePayload: unknown;
}

/** Input for appending a durable `public.outbox_events` record inside the signup transaction. */
export interface InsertRegistrationOutboxInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Record<string, unknown>;
}

/** Input for appending a PII-safe record to `public.audit_logs` inside the signup transaction. */
export interface InsertRegistrationAuditInput {
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceType: string;
  readonly resourceId: string;
  readonly requestId?: string;
  readonly detail: string;
  readonly newValue: Record<string, unknown>;
}
