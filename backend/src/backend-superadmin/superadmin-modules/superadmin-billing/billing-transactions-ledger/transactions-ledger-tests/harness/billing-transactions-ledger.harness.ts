import { SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION } from '../../transactions-ledger-constants/superadmin-billing-transactions-ledger-constants.ts';
import { SuperadminBillingTransactionsLedgerResponseMapper } from '../../transactions-ledger-mappers/superadmin-billing-transactions-ledger-response.mapper.ts';
import { SuperadminBillingTransactionsLedgerReadRepository } from '../../transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.ts';
import { SuperadminBillingTransactionsLedgerQueryService } from '../../transactions-ledger-services/superadmin-billing-transactions-ledger-query.service.ts';
import { seedTransactionsLedgerRepository } from './billing-transactions-ledger.seed.ts';

export function createTransactionsLedgerHarness() {
  const repository = new SuperadminBillingTransactionsLedgerReadRepository();
  seedTransactionsLedgerRepository(repository);
  const mapper = new SuperadminBillingTransactionsLedgerResponseMapper();
  const queryService = new SuperadminBillingTransactionsLedgerQueryService(repository, mapper);
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: [SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION],
  };
  return { queryService, actor };
}
