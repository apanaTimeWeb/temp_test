// RESPONSIBILITY: Standalone seed helper for accounting-financial-ledger (Rule 0G-B, Gate 8).
// FLOW: accounting-financial-ledger.harness.ts -> accounting-financial-ledger.seed.ts -> seeded in-memory state

/**
 * Deterministic idempotent seed entries for accounting-financial-ledger unit/harness tests.
 */
export function seedAccountingFinancialLedger(): ReadonlyArray<{ id: string; direction: 'DEBIT' | 'CREDIT'; amountMinorUnits: number; currency: string }> {
  return [
    { id: '00000000-0000-4000-8000-000000000101', direction: 'DEBIT', amountMinorUnits: 199900, currency: 'INR' },
    { id: '00000000-0000-4000-8000-000000000102', direction: 'CREDIT', amountMinorUnits: 199900, currency: 'INR' },
  ];
}
