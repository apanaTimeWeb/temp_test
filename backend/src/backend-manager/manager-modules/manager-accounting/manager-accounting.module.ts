// RESPONSIBILITY: Pure aggregator NestJS module for manager-accounting (Rule 0A.2 Domain Quarantine).
// FLOW: manager domain aggregator module -> ManagerAccountingModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AccountingDailySettlementModule } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/accounting-daily-settlement.module.js';
import { AccountingExpensesModule } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/accounting-expenses.module.js';
import { AccountingSeatGapReportModule } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/accounting-seat-gap-report.module.js';

@Module({
  imports: [AccountingDailySettlementModule, AccountingExpensesModule, AccountingSeatGapReportModule],
  exports: [AccountingDailySettlementModule, AccountingExpensesModule, AccountingSeatGapReportModule],
})
export class ManagerAccountingModule {}
