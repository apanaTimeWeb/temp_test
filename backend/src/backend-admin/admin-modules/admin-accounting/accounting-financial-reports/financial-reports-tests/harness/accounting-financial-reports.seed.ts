// RESPONSIBILITY: Standalone seed helper for accounting-financial-reports (Rule 0G-B, Gate 8).
// FLOW: accounting-financial-reports.harness.ts -> accounting-financial-reports.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for accounting-financial-reports unit/harness tests.
 */
export function seedAdminAccountingFinancialReports(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
