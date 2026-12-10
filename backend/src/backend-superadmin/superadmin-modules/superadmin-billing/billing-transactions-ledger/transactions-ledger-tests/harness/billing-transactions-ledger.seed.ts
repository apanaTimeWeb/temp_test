// RESPONSIBILITY: Superadmin module artifact for billing-transactions-ledger.seed.ts.
import { SuperadminBillingTransactionsLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.js';
import { TRANSACTIONS_LEDGER_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-tests/fixtures/mock-scenarios.js';

export function seedTransactionsLedgerRepository(
  repository: SuperadminBillingTransactionsLedgerReadRepository,
): void {
  repository.seed(TRANSACTIONS_LEDGER_MOCK_SCENARIOS);
}
