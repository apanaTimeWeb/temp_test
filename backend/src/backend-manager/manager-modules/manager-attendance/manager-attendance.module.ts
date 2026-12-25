// RESPONSIBILITY: Pure aggregator NestJS module for manager-attendance (Rule 0A.2 Domain Quarantine).
// FLOW: manager domain aggregator module -> ManagerAttendanceModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AttendanceAbsenteeReportModule } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/attendance-absentee-report.module.js';
import { AttendanceDailyModule } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/attendance-daily.module.js';
import { AttendanceMonthlyHistoryModule } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/attendance-monthly-history.module.js';
import { AttendanceQrScannerModule } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/attendance-qr-scanner.module.js';
import { AttendanceStaffModule } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/attendance-staff.module.js';

@Module({
  imports: [AttendanceAbsenteeReportModule, AttendanceDailyModule, AttendanceMonthlyHistoryModule, AttendanceQrScannerModule, AttendanceStaffModule],
  exports: [AttendanceAbsenteeReportModule, AttendanceDailyModule, AttendanceMonthlyHistoryModule, AttendanceQrScannerModule, AttendanceStaffModule],
})
export class ManagerAttendanceModule {}
