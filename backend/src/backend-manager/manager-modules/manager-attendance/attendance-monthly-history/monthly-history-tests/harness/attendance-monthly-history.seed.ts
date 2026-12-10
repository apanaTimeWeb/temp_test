// RESPONSIBILITY: Standalone seed helper for attendance-monthly-history (Rule 0G-B, Gate 8).
// FLOW: unit tests -> attendance-monthly-history.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for attendance-monthly-history unit/harness tests.
 */
export function seedManagerAttendanceMonthlyHistory(): ReadonlyArray<{ id: string; libraryId: string; branchId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000401', libraryId: '00000000-0000-4000-8000-000000000001', branchId: '00000000-0000-4000-8000-000000000002', status: 'ACTIVE' }];
}
