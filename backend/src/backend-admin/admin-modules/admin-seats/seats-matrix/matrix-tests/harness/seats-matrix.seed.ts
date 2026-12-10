// RESPONSIBILITY: Standalone seed helper for seats-matrix (Rule 0G-B, Gate 8).
// FLOW: seats-matrix.harness.ts -> seats-matrix.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for seats-matrix unit/harness tests.
 */
export function seedAdminSeatsMatrix(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
