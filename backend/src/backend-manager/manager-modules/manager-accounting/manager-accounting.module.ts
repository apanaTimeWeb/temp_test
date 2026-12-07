// RESPONSIBILITY: Pure aggregator NestJS module for manager-accounting (Rule 0A.2 Domain Quarantine).
// FLOW: ManagerAccountingModule -> BackendManagerModule
import { Module } from '@nestjs/common';
import { AccountingDailySettlementModule } from './accounting-daily-settlement/accounting-daily-settlement.module.ts';
import { AccountingExpensesModule } from './accounting-expenses/accounting-expenses.module.ts';
import { AccountingSeatGapReportModule } from './accounting-seat-gap-report/accounting-seat-gap-report.module.ts';

@Module({
  imports: [AccountingDailySettlementModule, AccountingExpensesModule, AccountingSeatGapReportModule],
  exports: [AccountingDailySettlementModule, AccountingExpensesModule, AccountingSeatGapReportModule],
})
export class ManagerAccountingModule {}
