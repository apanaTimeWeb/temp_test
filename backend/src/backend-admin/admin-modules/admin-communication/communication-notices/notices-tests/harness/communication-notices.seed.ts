// RESPONSIBILITY: Standalone seed helper for communication-notices (Rule 0G-B, Gate 8).
// FLOW: communication-notices.harness.ts -> communication-notices.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for communication-notices unit/harness tests.
 */
export function seedAdminCommunicationNotices(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
