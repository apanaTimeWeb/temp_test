// RESPONSIBILITY: NestJS module wiring for superadmin-accounting.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminAccountingModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AccountingFinancialLedgerModule } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/accounting-financial-ledger.module.js';

@Module({
  imports: [AccountingFinancialLedgerModule],
  exports: [AccountingFinancialLedgerModule],
})
export class SuperadminAccountingModule {}
