// RESPONSIBILITY: Standalone harness for billing-transactions-ledger (offline test execution).
// FLOW: unit tests -> billing-transactions-ledger.harness.ts -> seeded in-memory state

import { SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-constants/superadmin-billing-transactions-ledger-constants.js';
import { SuperadminBillingTransactionsLedgerResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-mappers/superadmin-billing-transactions-ledger-response.mapper.js';
import { SuperadminBillingTransactionsLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.js';
import { SuperadminBillingTransactionsLedgerQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-services/superadmin-billing-transactions-ledger-query.service.js';
import { seedTransactionsLedgerRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-tests/harness/billing-transactions-ledger.seed.js';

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
