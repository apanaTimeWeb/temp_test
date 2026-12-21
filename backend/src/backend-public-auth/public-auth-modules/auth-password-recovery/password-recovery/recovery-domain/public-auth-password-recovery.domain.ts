// RESPONSIBILITY: Pure domain models for password recovery (Rule 89, Rule 115).
// FLOW: Mapper -> Domain -> Service

/** Resolved account match used strictly inside the recovery service (never returned externally). */
export interface PublicAuthPasswordRecoveryIdentityMatchDomain {
  /** Matched `public.users.id` UUID. */
  readonly userId: string;
  /** Matched delivery channel derived from email vs phone lookup. */
  readonly channel: 'EMAIL' | 'PHONE';
}

/** Enumeration-safe result returned by the recovery workflow. */
export interface PublicAuthPasswordRecoveryResultDomain {
  /** Always `true` to prevent account discovery. */
  readonly accepted: boolean;
  /** Supplied UUIDv4 idempotency key or `null`. */
  readonly idempotencyKey: string | null;
}
