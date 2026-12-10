// RESPONSIBILITY: Standalone seed helper for settings-help-support (Rule 0G-B, Gate 8).
// FLOW: unit tests -> settings-help-support.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for settings-help-support unit/harness tests.
 */
export function seedManagerSettingsHelpSupport(): ReadonlyArray<{ id: string; libraryId: string; branchId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000401', libraryId: '00000000-0000-4000-8000-000000000001', branchId: '00000000-0000-4000-8000-000000000002', status: 'ACTIVE' }];
}
