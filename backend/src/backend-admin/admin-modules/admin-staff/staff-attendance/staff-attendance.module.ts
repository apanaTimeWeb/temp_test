import { Module } from '@nestjs/common';
import {
  AdminStaffAttendanceCommandController,
  AdminStaffAttendanceQueryController,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-controllers/admin-staff-attendance.controller.js';
import { AdminStaffAttendanceRepository } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance.repository.js';
import { AdminStaffAttendanceService } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-services/admin-staff-attendance.service.js';

@Module({
  controllers: [AdminStaffAttendanceQueryController, AdminStaffAttendanceCommandController],
  providers: [AdminStaffAttendanceRepository, AdminStaffAttendanceService],
  exports: [AdminStaffAttendanceService],
})
export class StaffAttendanceModule {}
