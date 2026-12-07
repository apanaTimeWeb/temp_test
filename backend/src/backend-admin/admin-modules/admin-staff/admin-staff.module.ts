import { Module } from '@nestjs/common';
import { StaffAttendanceModule } from './staff-attendance/staff-attendance.module.ts';
import { StaffDirectoryModule } from './staff-directory/staff-directory.module.ts';
import { StaffPayrollModule } from './staff-payroll/staff-payroll.module.ts';

@Module({
  imports: [StaffDirectoryModule, StaffAttendanceModule, StaffPayrollModule],
  exports: [StaffDirectoryModule, StaffAttendanceModule, StaffPayrollModule],
})
export class AdminStaffDomainModule {}
