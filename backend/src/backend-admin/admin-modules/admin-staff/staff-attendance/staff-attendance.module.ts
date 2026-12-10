// RESPONSIBILITY: NestJS module wiring for staff-attendance: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> StaffAttendanceModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminStaffAttendanceQueryController } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-controllers/admin-staff-attendance-query.controller.js';
import { AdminStaffAttendanceCommandController } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-controllers/admin-staff-attendance-command.controller.js';
import { AdminStaffAttendanceRepository } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance.repository.js';
import { AdminStaffAttendanceService } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-services/admin-staff-attendance.service.js';

@Module({
  controllers: [AdminStaffAttendanceQueryController, AdminStaffAttendanceCommandController],
  providers: [AdminStaffAttendanceRepository, AdminStaffAttendanceService],
  exports: [AdminStaffAttendanceService],
})
export class StaffAttendanceModule {}
