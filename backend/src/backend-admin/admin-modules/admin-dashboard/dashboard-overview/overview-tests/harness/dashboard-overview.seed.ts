// RESPONSIBILITY: Standalone seed helper for dashboard-overview (Rule 0G-B, Gate 8).
// FLOW: dashboard-overview.harness.ts -> dashboard-overview.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for dashboard-overview unit/harness tests.
 */
export function seedAdminDashboardOverview(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
