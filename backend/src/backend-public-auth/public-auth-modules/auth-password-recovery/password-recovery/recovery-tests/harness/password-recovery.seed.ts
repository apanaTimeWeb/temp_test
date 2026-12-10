// RESPONSIBILITY: Standalone seed helper for password-recovery (Rule 0G-B, Gate 8).
// FLOW: password-recovery.harness.ts -> password-recovery.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for password-recovery unit/harness tests.
 */
export function seedPublicAuthPasswordRecovery(): ReadonlyArray<{ id: string; email: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000501', email: 'demo@libraryos.example', status: 'ACTIVE' }];
}
