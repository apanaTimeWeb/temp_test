// RESPONSIBILITY: Standalone seed helper for accounting-expenses (Rule 0G-B, Gate 8).
// FLOW: accounting-expenses.harness.ts -> accounting-expenses.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for accounting-expenses unit/harness tests.
 */
export function seedAdminAccountingExpenses(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
