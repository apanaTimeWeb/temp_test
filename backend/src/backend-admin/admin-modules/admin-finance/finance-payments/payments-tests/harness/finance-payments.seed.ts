// RESPONSIBILITY: Standalone seed helper for finance-payments (Rule 0G-B, Gate 8).
// FLOW: finance-payments.harness.ts -> finance-payments.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for finance-payments unit/harness tests.
 */
export function seedAdminFinancePayments(): ReadonlyArray<{ id: string; libraryId: string; status: string }> {
  return [{ id: '00000000-0000-4000-8000-000000000301', libraryId: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }];
}
