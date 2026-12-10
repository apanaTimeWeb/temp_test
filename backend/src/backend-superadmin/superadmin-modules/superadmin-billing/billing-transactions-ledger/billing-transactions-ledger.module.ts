// RESPONSIBILITY: Superadmin module artifact for billing-transactions-ledger.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminBillingTransactionsLedgerQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-controllers/superadmin-billing-transactions-ledger-query.controller.js';
import { SuperadminBillingTransactionsLedgerResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-mappers/superadmin-billing-transactions-ledger-response.mapper.js';
import { SuperadminBillingTransactionsLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.js';
import { SuperadminBillingTransactionsLedgerQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-services/superadmin-billing-transactions-ledger-query.service.js';

@Module({
  controllers: [SuperadminBillingTransactionsLedgerQueryController],
  providers: [
    SuperadminBillingTransactionsLedgerReadRepository,
    SuperadminBillingTransactionsLedgerResponseMapper,
    SuperadminBillingTransactionsLedgerQueryService,
  ],
  exports: [SuperadminBillingTransactionsLedgerQueryService],
})
export class BillingTransactionsLedgerModule {}
