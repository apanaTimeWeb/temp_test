// RESPONSIBILITY: Pure aggregator NestJS module for manager-attendance (Rule 0A.2 Domain Quarantine).
// FLOW: ManagerAttendanceModule -> BackendManagerModule
import { Module } from '@nestjs/common';
import { AttendanceAbsenteeReportModule } from './attendance-absentee-report/attendance-absentee-report.module.ts';
import { AttendanceDailyModule } from './attendance-daily/attendance-daily.module.ts';
import { AttendanceMonthlyHistoryModule } from './attendance-monthly-history/attendance-monthly-history.module.ts';
import { AttendanceQrScannerModule } from './attendance-qr-scanner/attendance-qr-scanner.module.ts';

@Module({
  imports: [AttendanceAbsenteeReportModule, AttendanceDailyModule, AttendanceMonthlyHistoryModule, AttendanceQrScannerModule],
  exports: [AttendanceAbsenteeReportModule, AttendanceDailyModule, AttendanceMonthlyHistoryModule, AttendanceQrScannerModule],
})
export class ManagerAttendanceModule {}
