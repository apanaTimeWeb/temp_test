import { Module } from '@nestjs/common';
import { AccountingFinancialLedgerModule } from './accounting-financial-ledger/accounting-financial-ledger.module.ts';

@Module({
  imports: [AccountingFinancialLedgerModule],
  exports: [AccountingFinancialLedgerModule],
})
export class SuperadminAccountingModule {}
