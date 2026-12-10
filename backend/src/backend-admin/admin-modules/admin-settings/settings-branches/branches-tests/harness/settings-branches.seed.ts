// RESPONSIBILITY: Standalone seed helper for settings-branches (Rule 0G-B, Gate 8).
// FLOW: settings-branches.harness.ts -> settings-branches.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for settings-branches unit/harness tests.
 */
export function seedAdminSettingsBranches(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
