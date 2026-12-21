// RESPONSIBILITY: Standalone seed helper for password-recovery (Rule 0G-B, Gate 8).
// FLOW: password-recovery.harness.ts -> password-recovery.seed.ts -> deterministic offline test data

/** Deterministic seed record shape used by offline unit/harness checks. */
export interface PublicAuthPasswordRecoverySeedRecord {
  readonly id: string;
  readonly email: string;
  readonly status: 'ACTIVE';
}

/**
 * Returns deterministic, idempotent seed entries for password-recovery harness tests.
 * Never seeds production credentials or real PII.
 */
export function seedPublicAuthPasswordRecovery(): ReadonlyArray<PublicAuthPasswordRecoverySeedRecord> {
  return [{ id: '00000000-0000-4000-8000-000000000501', email: 'demo@libraryos.example', status: 'ACTIVE' }];
}
