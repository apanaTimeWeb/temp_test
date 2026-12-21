// RESPONSIBILITY: Standalone seed helper for account-registration (Rule 0G-B, Gate 8).
// FLOW: account-registration.harness.ts -> account-registration.seed.ts -> deterministic offline test data

/** Deterministic seed record shape used by offline unit/harness checks. */
export interface PublicAuthRegistrationSeedRecord {
  readonly id: string;
  readonly email: string;
  readonly status: 'PENDING_WIZARD' | 'COMPLETED' | 'CANCELLED';
}

/**
 * Returns deterministic, idempotent seed entries for account-registration harness tests.
 * Never seeds production credentials or real PII.
 */
export function seedPublicAuthAccountRegistration(): ReadonlyArray<PublicAuthRegistrationSeedRecord> {
  return [{ id: '00000000-0000-4000-8000-000000000501', email: 'demo@libraryos.example', status: 'PENDING_WIZARD' }];
}
