// RESPONSIBILITY: Standalone seed helper for accounting-daily-settlement (Rule 0G-B, Gate 8).
// FLOW: accounting-daily-settlement.harness.ts -> accounting-daily-settlement.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for accounting-daily-settlement unit/harness tests.
 */
export function seedAdminAccountingDailySettlement(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
