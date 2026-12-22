// RESPONSIBILITY: Autonomous sub-module NestJS registration for attendance-daily (Rule 0A.2).
// FLOW: manager domain aggregator module -> AttendanceDailyModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerAttendanceDailyQueryController } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-controllers/manager-attendance-daily-query.controller.js';
import { ManagerAttendanceDailyCommandController } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-controllers/manager-attendance-daily-command.controller.js';
import { ManagerAttendanceDailyReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily-read.repository.js';
import { ManagerAttendanceDailyRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily.repository.js';
import { ManagerAttendanceDailyService } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-services/manager-attendance-daily.service.js';

@Module({
  controllers: [ManagerAttendanceDailyQueryController, ManagerAttendanceDailyCommandController],
  providers: [ManagerAttendanceDailyReadRepository, ManagerAttendanceDailyRepository, ManagerAttendanceDailyService],
  exports: [ManagerAttendanceDailyService],
})
export class AttendanceDailyModule {}
