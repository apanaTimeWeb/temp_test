// RESPONSIBILITY: Standalone seed helper for finance-referrals (Rule 0G-B, Gate 8).
// FLOW: finance-referrals.harness.ts -> finance-referrals.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for finance-referrals unit/harness tests.
 */
export function seedAdminFinanceReferrals(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
