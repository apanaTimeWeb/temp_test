// RESPONSIBILITY: Autonomous sub-module NestJS registration for accounting-seat-gap-report (Rule 0A.2).
// FLOW: manager domain aggregator module -> AccountingSeatGapReportModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerAccountingSeatGapReportCommandController } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-controllers/manager-accounting-seat-gap-report-command.controller.js';
import { ManagerAccountingSeatGapReportQueryController } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-controllers/manager-accounting-seat-gap-report.controller.js';
import { ManagerAccountingSeatGapReportReadRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report-read.repository.js';
import { ManagerAccountingSeatGapReportRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report.repository.js';
import { ManagerAccountingSeatGapReportService } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-services/manager-accounting-seat-gap-report.service.js';

@Module({
  controllers: [ManagerAccountingSeatGapReportQueryController, ManagerAccountingSeatGapReportCommandController],
  providers: [ManagerAccountingSeatGapReportReadRepository, ManagerAccountingSeatGapReportRepository, ManagerAccountingSeatGapReportService],
  exports: [ManagerAccountingSeatGapReportService],
})
export class AccountingSeatGapReportModule {}
