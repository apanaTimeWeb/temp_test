import { Module } from '@nestjs/common';
import { AdminAccountingSeatGapReportQueryController } from './seat-gap-report-controllers/admin-accounting-seat-gap-report.controller.ts';
import { AdminAccountingSeatGapReportRepository } from './seat-gap-report-repositories/admin-accounting-seat-gap-report.repository.ts';
import { AdminAccountingSeatGapReportService } from './seat-gap-report-services/admin-accounting-seat-gap-report.service.ts';

@Module({
  controllers: [AdminAccountingSeatGapReportQueryController],
  providers: [AdminAccountingSeatGapReportRepository, AdminAccountingSeatGapReportService],
  exports: [AdminAccountingSeatGapReportService],
})
export class AccountingSeatGapReportModule {}
