import { Module } from '@nestjs/common';
import { SuperadminBillingTransactionsLedgerQueryController } from './transactions-ledger-controllers/superadmin-billing-transactions-ledger-query.controller.ts';
import { SuperadminBillingTransactionsLedgerResponseMapper } from './transactions-ledger-mappers/superadmin-billing-transactions-ledger-response.mapper.ts';
import { SuperadminBillingTransactionsLedgerReadRepository } from './transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.ts';
import { SuperadminBillingTransactionsLedgerQueryService } from './transactions-ledger-services/superadmin-billing-transactions-ledger-query.service.ts';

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
