// RESPONSIBILITY: Admin module artifact for admin-accounting.module.ts.
import { Module } from '@nestjs/common';
import { AccountingDailySettlementModule } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/accounting-daily-settlement.module.js';
import { AccountingExpensesModule } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/accounting-expenses.module.js';
import { AccountingFinancialReportsModule } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/accounting-financial-reports.module.js';
import { AccountingSeatGapReportModule } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/accounting-seat-gap-report.module.js';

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
