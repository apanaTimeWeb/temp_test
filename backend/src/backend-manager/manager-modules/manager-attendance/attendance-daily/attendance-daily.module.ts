// RESPONSIBILITY: Autonomous sub-module NestJS registration for attendance-daily (Rule 0A.2).
// FLOW: AttendanceDailyModule -> ManagerAttendanceModule
import { Module } from '@nestjs/common';
import {
  ManagerAttendanceDailyCommandController,
  ManagerAttendanceDailyQueryController,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-controllers/manager-attendance-daily.controller.js';
import { ManagerAttendanceDailyRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily.repository.js';
import { ManagerAttendanceDailyService } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-services/manager-attendance-daily.service.js';

@Module({
  controllers: [ManagerAttendanceDailyQueryController, ManagerAttendanceDailyCommandController],
  providers: [ManagerAttendanceDailyRepository, ManagerAttendanceDailyService],
  exports: [ManagerAttendanceDailyService],
})
export class AttendanceDailyModule {}
