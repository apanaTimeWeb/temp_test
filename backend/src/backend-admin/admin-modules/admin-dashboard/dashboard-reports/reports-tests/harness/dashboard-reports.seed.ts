// RESPONSIBILITY: Standalone seed helper for dashboard-reports (Rule 0G-B, Gate 8).
// FLOW: dashboard-reports.harness.ts -> dashboard-reports.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for dashboard-reports unit/harness tests.
 */
export function seedAdminDashboardReports(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
