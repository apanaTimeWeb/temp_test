// RESPONSIBILITY: Autonomous sub-module NestJS registration for accounting-seat-gap-report (Rule 0A.2).
// FLOW: AccountingSeatGapReportModule -> ManagerAccountingModule
import { Module } from '@nestjs/common';
import { ManagerAccountingSeatGapReportQueryController } from './seat-gap-report-controllers/manager-accounting-seat-gap-report.controller.ts';
import { ManagerAccountingSeatGapReportRepository } from './seat-gap-report-repositories/manager-accounting-seat-gap-report.repository.ts';
import { ManagerAccountingSeatGapReportService } from './seat-gap-report-services/manager-accounting-seat-gap-report.service.ts';

@Module({
  controllers: [ManagerAccountingSeatGapReportQueryController],
  providers: [ManagerAccountingSeatGapReportRepository, ManagerAccountingSeatGapReportService],
  exports: [ManagerAccountingSeatGapReportService],
})
export class AccountingSeatGapReportModule {}
