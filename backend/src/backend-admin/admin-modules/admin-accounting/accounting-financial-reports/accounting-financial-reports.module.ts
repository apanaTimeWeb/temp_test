// RESPONSIBILITY: NestJS module wiring for accounting-financial-reports: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> AccountingFinancialReportsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminAccountingFinancialReportsQueryController } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-controllers/admin-accounting-financial-reports.controller.js';
import { AdminAccountingFinancialReportsRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-repositories/admin-accounting-financial-reports.repository.js';
import { AdminAccountingFinancialReportsService } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-services/admin-accounting-financial-reports.service.js';

@Module({
  controllers: [AdminAccountingFinancialReportsQueryController],
  providers: [AdminAccountingFinancialReportsRepository, AdminAccountingFinancialReportsService],
  exports: [AdminAccountingFinancialReportsService],
})
export class AccountingFinancialReportsModule {}
