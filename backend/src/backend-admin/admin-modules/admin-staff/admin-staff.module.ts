import { Module } from '@nestjs/common';
import { StaffAttendanceModule } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/staff-attendance.module.js';
import { StaffDirectoryModule } from '@/backend-admin/admin-modules/admin-staff/staff-directory/staff-directory.module.js';
import { StaffPayrollModule } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/staff-payroll.module.js';

@Module({
  imports: [StaffDirectoryModule, StaffAttendanceModule, StaffPayrollModule],
  exports: [StaffDirectoryModule, StaffAttendanceModule, StaffPayrollModule],
})
export class AdminStaffDomainModule {}
