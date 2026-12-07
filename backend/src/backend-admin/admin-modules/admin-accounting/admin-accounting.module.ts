import { Module } from '@nestjs/common';
import { AccountingDailySettlementModule } from './accounting-daily-settlement/accounting-daily-settlement.module.ts';
import { AccountingExpensesModule } from './accounting-expenses/accounting-expenses.module.ts';
import { AccountingFinancialReportsModule } from './accounting-financial-reports/accounting-financial-reports.module.ts';
import { AccountingSeatGapReportModule } from './accounting-seat-gap-report/accounting-seat-gap-report.module.ts';

@Module({
  imports: [
    AccountingExpensesModule,
    AccountingDailySettlementModule,
    AccountingFinancialReportsModule,
    AccountingSeatGapReportModule,
  ],
  exports: [
    AccountingExpensesModule,
    AccountingDailySettlementModule,
    AccountingFinancialReportsModule,
    AccountingSeatGapReportModule,
  ],
})
export class AdminAccountingDomainModule {}
