import { Module } from '@nestjs/common';
import { AdminAccountingFinancialReportsQueryController } from './financial-reports-controllers/admin-accounting-financial-reports.controller.ts';
import { AdminAccountingFinancialReportsRepository } from './financial-reports-repositories/admin-accounting-financial-reports.repository.ts';
import { AdminAccountingFinancialReportsService } from './financial-reports-services/admin-accounting-financial-reports.service.ts';

@Module({
  controllers: [AdminAccountingFinancialReportsQueryController],
  providers: [AdminAccountingFinancialReportsRepository, AdminAccountingFinancialReportsService],
  exports: [AdminAccountingFinancialReportsService],
})
export class AccountingFinancialReportsModule {}
