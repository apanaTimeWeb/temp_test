// RESPONSIBILITY: Standalone seed helper for finance-auto-suspend (Rule 0G-B, Gate 8).
// FLOW: finance-auto-suspend.harness.ts -> finance-auto-suspend.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for finance-auto-suspend unit/harness tests.
 */
export function seedAdminFinanceAutoSuspend(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
