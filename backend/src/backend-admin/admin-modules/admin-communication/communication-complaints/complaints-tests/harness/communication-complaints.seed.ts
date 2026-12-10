// RESPONSIBILITY: Standalone seed helper for communication-complaints (Rule 0G-B, Gate 8).
// FLOW: communication-complaints.harness.ts -> communication-complaints.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for communication-complaints unit/harness tests.
 */
export function seedAdminCommunicationComplaints(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
