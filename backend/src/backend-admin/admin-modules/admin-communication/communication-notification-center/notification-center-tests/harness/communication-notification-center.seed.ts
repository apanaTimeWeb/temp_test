// RESPONSIBILITY: Standalone seed helper for communication-notification-center (Rule 0G-B, Gate 8).
// FLOW: communication-notification-center.harness.ts -> communication-notification-center.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for communication-notification-center unit/harness tests.
 */
export function seedAdminCommunicationNotificationCenter(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
