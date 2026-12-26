// RESPONSIBILITY: Autonomous sub-module NestJS registration for manager-attendance/attendance-staff (S23 #1b).
// FLOW: ManagerAttendanceModule -> AttendanceStaffModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerAttendanceStaffCommandController } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-controllers/manager-attendance-staff-command.controller.js';
import { ManagerAttendanceStaffQueryController } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-controllers/manager-attendance-staff-query.controller.js';
import { ManagerAttendanceStaffRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff.repository.js';
import { ManagerAttendanceStaffService } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-services/manager-attendance-staff.service.js';

@Module({
  controllers: [ManagerAttendanceStaffQueryController, ManagerAttendanceStaffCommandController],
  providers: [ManagerAttendanceStaffRepository, ManagerAttendanceStaffService],
  exports: [ManagerAttendanceStaffService],
})
export class AttendanceStaffModule {}
