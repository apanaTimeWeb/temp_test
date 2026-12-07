import { SuperadminBillingTransactionsLedgerReadRepository } from '../../transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.ts';
import { TRANSACTIONS_LEDGER_MOCK_SCENARIOS } from '../fixtures/mock-scenarios.ts';

export function seedTransactionsLedgerRepository(
  repository: SuperadminBillingTransactionsLedgerReadRepository,
): void {
  repository.seed(TRANSACTIONS_LEDGER_MOCK_SCENARIOS);
}
