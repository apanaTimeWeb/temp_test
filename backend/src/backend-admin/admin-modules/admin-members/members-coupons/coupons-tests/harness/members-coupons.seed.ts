// RESPONSIBILITY: Standalone seed helper for members-coupons (Rule 0G-B, Gate 8).
// FLOW: members-coupons.harness.ts -> members-coupons.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for members-coupons unit/harness tests.
 */
export function seedAdminMembersCoupons(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
