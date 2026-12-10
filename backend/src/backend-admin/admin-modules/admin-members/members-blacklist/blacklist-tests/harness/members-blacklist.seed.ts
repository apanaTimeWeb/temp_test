// RESPONSIBILITY: Standalone seed helper for members-blacklist (Rule 0G-B, Gate 8).
// FLOW: members-blacklist.harness.ts -> members-blacklist.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for members-blacklist unit/harness tests.
 */
export function seedAdminMembersBlacklist(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
