// RESPONSIBILITY: Standalone seed helper for staff-directory (Rule 0G-B, Gate 8).
// FLOW: staff-directory.harness.ts -> staff-directory.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for staff-directory unit/harness tests.
 */
export function seedAdminStaffDirectory(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
