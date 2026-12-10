// RESPONSIBILITY: Standalone seed helper for finance-auto-suspend (Rule 0G-B, Gate 8).
// FLOW: unit tests -> finance-auto-suspend.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for finance-auto-suspend unit/harness tests.
 */
export function seedManagerFinanceAutoSuspend(): ReadonlyArray<{ id: string; libraryId: string; branchId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000401', libraryId: '00000000-0000-4000-8000-000000000001', branchId: '00000000-0000-4000-8000-000000000002', status: 'ACTIVE' }];
}
