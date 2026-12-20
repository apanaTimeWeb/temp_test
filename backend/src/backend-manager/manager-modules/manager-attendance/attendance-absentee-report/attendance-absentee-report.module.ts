// RESPONSIBILITY: Autonomous sub-module NestJS registration for attendance-absentee-report (Rule 0A.2).
// FLOW: manager domain aggregator module -> AttendanceAbsenteeReportModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerAttendanceAbsenteeReportQueryController } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-controllers/manager-attendance-absentee-report-query.controller.js';
import { ManagerAttendanceAbsenteeReportCommandController } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-controllers/manager-attendance-absentee-report-command.controller.js';
import { ManagerAttendanceAbsenteeReportReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report-read.repository.js';
import { ManagerAttendanceAbsenteeReportRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report.repository.js';
import { ManagerAttendanceAbsenteeReportService } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-services/manager-attendance-absentee-report.service.js';

@Module({
  controllers: [ManagerAttendanceAbsenteeReportQueryController, ManagerAttendanceAbsenteeReportCommandController],
  providers: [ManagerAttendanceAbsenteeReportReadRepository, ManagerAttendanceAbsenteeReportRepository, ManagerAttendanceAbsenteeReportService],
  exports: [ManagerAttendanceAbsenteeReportService],
})
export class AttendanceAbsenteeReportModule {}
