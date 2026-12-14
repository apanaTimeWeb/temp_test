// RESPONSIBILITY: Offline test harness for accounting-financial-ledger.
// FLOW: unit tests -> accounting-financial-ledger.harness.ts -> seeded in-memory state

export const accountingFinancialLedgerHarness = { module: 'accounting-financial-ledger', states: ['loading', 'empty', 'error', 'validation', 'forbidden', 'success', 'partial', 'conflict'] as const };
