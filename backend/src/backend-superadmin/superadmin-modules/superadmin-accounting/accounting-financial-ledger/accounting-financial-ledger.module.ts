import { Module } from '@nestjs/common';
import { SuperadminAccountingFinancialLedgerQueryController } from './financial-ledger-controllers/superadmin-accounting-financial-ledger-query.controller.ts';
import { SuperadminAccountingFinancialLedgerReadRepository } from './financial-ledger-repositories/superadmin-accounting-financial-ledger-read.repository.ts';
import { SuperadminAccountingFinancialLedgerQueryService } from './financial-ledger-services/superadmin-accounting-financial-ledger-query.service.ts';

@Module({
  controllers: [SuperadminAccountingFinancialLedgerQueryController],
  providers: [
    SuperadminAccountingFinancialLedgerReadRepository,
    SuperadminAccountingFinancialLedgerQueryService,
  ],
  exports: [
    SuperadminAccountingFinancialLedgerQueryService,
    SuperadminAccountingFinancialLedgerReadRepository,
  ],
})
export class AccountingFinancialLedgerModule {}
