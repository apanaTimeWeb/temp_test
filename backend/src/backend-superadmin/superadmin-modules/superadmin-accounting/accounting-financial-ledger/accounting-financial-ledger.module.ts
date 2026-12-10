// RESPONSIBILITY: NestJS module wiring for accounting-financial-ledger: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> AccountingFinancialLedgerModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminAccountingFinancialLedgerQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-controllers/superadmin-accounting-financial-ledger-query.controller.js';
import { SuperadminAccountingFinancialLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-repositories/superadmin-accounting-financial-ledger-read.repository.js';
import { SuperadminAccountingFinancialLedgerQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-services/superadmin-accounting-financial-ledger-query.service.js';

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
