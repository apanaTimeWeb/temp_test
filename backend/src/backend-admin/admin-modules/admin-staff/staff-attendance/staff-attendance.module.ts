import { Module } from '@nestjs/common';
import {
  AdminStaffAttendanceCommandController,
  AdminStaffAttendanceQueryController,
} from './attendance-controllers/admin-staff-attendance.controller.ts';
import { AdminStaffAttendanceRepository } from './attendance-repositories/admin-staff-attendance.repository.ts';
import { AdminStaffAttendanceService } from './attendance-services/admin-staff-attendance.service.ts';

@Module({
  controllers: [AdminStaffAttendanceQueryController, AdminStaffAttendanceCommandController],
  providers: [AdminStaffAttendanceRepository, AdminStaffAttendanceService],
  exports: [AdminStaffAttendanceService],
})
export class StaffAttendanceModule {}
