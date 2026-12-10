// RESPONSIBILITY: Standalone seed for billing-transactions-ledger (offline test execution).
// FLOW: unit tests -> billing-transactions-ledger.seed.ts -> seeded in-memory state

import { SuperadminBillingTransactionsLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.js';
import { TRANSACTIONS_LEDGER_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-tests/fixtures/superadmin-billing-transactions-ledger-mock-scenarios.js';

export function seedTransactionsLedgerRepository(
  repository: SuperadminBillingTransactionsLedgerReadRepository,
): void {
  repository.seed(TRANSACTIONS_LEDGER_MOCK_SCENARIOS);
}
