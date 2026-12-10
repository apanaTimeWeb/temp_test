// RESPONSIBILITY: Standalone seed helper for lockers-matrix (Rule 0G-B, Gate 8).
// FLOW: lockers-matrix.harness.ts -> lockers-matrix.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for lockers-matrix unit/harness tests.
 */
export function seedAdminLockersMatrix(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
