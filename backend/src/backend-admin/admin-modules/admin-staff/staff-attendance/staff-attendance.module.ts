// RESPONSIBILITY: NestJS module wiring for staff-attendance: registers its controllers, service, and concern-split repositories.
// FLOW: AdminStaffDomainModule -> StaffAttendanceModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminStaffAttendanceQueryController } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-controllers/admin-staff-attendance-query.controller.js';
import { AdminStaffAttendanceCommandController } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-controllers/admin-staff-attendance-command.controller.js';
import { AdminStaffAttendanceReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-read.repository.js';
import { AdminStaffAttendanceWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-write.repository.js';
import { AdminStaffAttendanceService } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-services/admin-staff-attendance.service.js';

@Module({
  controllers: [AdminStaffAttendanceQueryController, AdminStaffAttendanceCommandController],
  providers: [AdminStaffAttendanceReadRepository, AdminStaffAttendanceWriteRepository, AdminStaffAttendanceService],
  exports: [AdminStaffAttendanceService],
})
export class StaffAttendanceModule {}
