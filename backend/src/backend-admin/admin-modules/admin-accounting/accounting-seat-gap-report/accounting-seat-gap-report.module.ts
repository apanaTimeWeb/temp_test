// RESPONSIBILITY: NestJS module wiring for accounting-seat-gap-report: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> AccountingSeatGapReportModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminAccountingSeatGapReportQueryController } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-controllers/admin-accounting-seat-gap-report.controller.js';
import { AdminAccountingSeatGapReportRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-repositories/admin-accounting-seat-gap-report.repository.js';
import { AdminAccountingSeatGapReportService } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-services/admin-accounting-seat-gap-report.service.js';

@Module({
  controllers: [AdminAccountingSeatGapReportQueryController],
  providers: [AdminAccountingSeatGapReportRepository, AdminAccountingSeatGapReportService],
  exports: [AdminAccountingSeatGapReportService],
})
export class AccountingSeatGapReportModule {}
