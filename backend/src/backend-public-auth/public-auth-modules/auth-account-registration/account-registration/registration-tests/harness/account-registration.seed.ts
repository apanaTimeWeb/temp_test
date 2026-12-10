// RESPONSIBILITY: Standalone seed helper for account-registration (Rule 0G-B, Gate 8).
// FLOW: account-registration.harness.ts -> account-registration.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for account-registration unit/harness tests.
 */
export function seedPublicAuthAccountRegistration(): ReadonlyArray<{ id: string; email: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000501', email: 'demo@libraryos.example', status: 'ACTIVE' }];
}
