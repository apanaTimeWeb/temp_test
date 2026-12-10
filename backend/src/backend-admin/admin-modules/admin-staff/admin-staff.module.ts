// RESPONSIBILITY: NestJS module wiring for admin-staff.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> AdminStaffDomainModule -> controllers/providers

import { Module } from '@nestjs/common';

import { StaffAttendanceModule } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/staff-attendance.module.js';
import { StaffDirectoryModule } from '@/backend-admin/admin-modules/admin-staff/staff-directory/staff-directory.module.js';
import { StaffPayrollModule } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/staff-payroll.module.js';

@Module({
  imports: [StaffAttendanceModule, StaffPayrollModule, StaffDirectoryModule],
  exports: [StaffAttendanceModule, StaffPayrollModule, StaffDirectoryModule],
})
export class AdminStaffDomainModule {}
