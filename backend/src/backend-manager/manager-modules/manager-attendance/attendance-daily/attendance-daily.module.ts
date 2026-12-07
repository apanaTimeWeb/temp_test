// RESPONSIBILITY: Autonomous sub-module NestJS registration for attendance-daily (Rule 0A.2).
// FLOW: AttendanceDailyModule -> ManagerAttendanceModule
import { Module } from '@nestjs/common';
import {
  ManagerAttendanceDailyCommandController,
  ManagerAttendanceDailyQueryController,
} from './daily-controllers/manager-attendance-daily.controller.ts';
import { ManagerAttendanceDailyRepository } from './daily-repositories/manager-attendance-daily.repository.ts';
import { ManagerAttendanceDailyService } from './daily-services/manager-attendance-daily.service.ts';

@Module({
  controllers: [ManagerAttendanceDailyQueryController, ManagerAttendanceDailyCommandController],
  providers: [ManagerAttendanceDailyRepository, ManagerAttendanceDailyService],
  exports: [ManagerAttendanceDailyService],
})
export class AttendanceDailyModule {}
