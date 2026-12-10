// RESPONSIBILITY: Standalone seed helper for password-reset (Rule 0G-B, Gate 8).
// FLOW: password-reset.harness.ts -> password-reset.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for password-reset unit/harness tests.
 */
export function seedPublicAuthPasswordReset(): ReadonlyArray<{ id: string; email: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000501', email: 'demo@libraryos.example', status: 'ACTIVE' }];
}
