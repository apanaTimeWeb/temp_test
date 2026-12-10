// RESPONSIBILITY: Autonomous sub-module NestJS registration for attendance-monthly-history (Rule 0A.2).
// FLOW: manager domain aggregator module -> AttendanceMonthlyHistoryModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerAttendanceMonthlyHistoryQueryController } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-controllers/manager-attendance-monthly-history.controller.js';
import { ManagerAttendanceMonthlyHistoryRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-repositories/manager-attendance-monthly-history.repository.js';
import { ManagerAttendanceMonthlyHistoryService } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-services/manager-attendance-monthly-history.service.js';

@Module({
  controllers: [ManagerAttendanceMonthlyHistoryQueryController],
  providers: [ManagerAttendanceMonthlyHistoryRepository, ManagerAttendanceMonthlyHistoryService],
  exports: [ManagerAttendanceMonthlyHistoryService],
})
export class AttendanceMonthlyHistoryModule {}
