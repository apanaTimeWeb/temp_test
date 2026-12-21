// RESPONSIBILITY: Standalone seed helper for password-reset (Rule 0G-B, Gate 8).
// FLOW: password-reset.harness.ts -> password-reset.seed.ts -> deterministic offline test data

/** Deterministic seed record shape used by offline unit/harness checks. */
export interface PublicAuthPasswordResetSeedRecord {
  readonly id: string;
  readonly email: string;
  readonly status: 'ACTIVE';
}

/**
 * Returns deterministic, idempotent seed entries for password-reset harness tests.
 * Never seeds production credentials or real PII.
 */
export function seedPublicAuthPasswordReset(): ReadonlyArray<PublicAuthPasswordResetSeedRecord> {
  return [{ id: '00000000-0000-4000-8000-000000000501', email: 'demo@libraryos.example', status: 'ACTIVE' }];
}
