// RESPONSIBILITY: Standalone seed helper for settings-profile (Rule 0G-B, Gate 8).
// FLOW: settings-profile.harness.ts -> settings-profile.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for settings-profile unit/harness tests.
 */
export function seedAdminSettingsProfile(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
