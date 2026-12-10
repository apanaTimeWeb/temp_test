// RESPONSIBILITY: Standalone seed helper for finance-security-deposits (Rule 0G-B, Gate 8).
// FLOW: finance-security-deposits.harness.ts -> finance-security-deposits.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for finance-security-deposits unit/harness tests.
 */
export function seedAdminFinanceSecurityDeposits(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
