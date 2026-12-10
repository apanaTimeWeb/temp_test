// RESPONSIBILITY: Standalone seed helper for settings-security (Rule 0G-B, Gate 8).
// FLOW: settings-security.harness.ts -> settings-security.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for settings-security unit/harness tests.
 */
export function seedAdminSettingsSecurity(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
