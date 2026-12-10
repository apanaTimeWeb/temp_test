// RESPONSIBILITY: Standalone seed helper for shifts-management (Rule 0G-B, Gate 8).
// FLOW: shifts-management.harness.ts -> shifts-management.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for shifts-management unit/harness tests.
 */
export function seedAdminShiftsManagement(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
