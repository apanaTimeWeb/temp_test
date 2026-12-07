// RESPONSIBILITY: Autonomous sub-module NestJS registration for attendance-monthly-history (Rule 0A.2).
// FLOW: AttendanceMonthlyHistoryModule -> ManagerAttendanceModule
import { Module } from '@nestjs/common';
import { ManagerAttendanceMonthlyHistoryQueryController } from './monthly-history-controllers/manager-attendance-monthly-history.controller.ts';
import { ManagerAttendanceMonthlyHistoryRepository } from './monthly-history-repositories/manager-attendance-monthly-history.repository.ts';
import { ManagerAttendanceMonthlyHistoryService } from './monthly-history-services/manager-attendance-monthly-history.service.ts';

@Module({
  controllers: [ManagerAttendanceMonthlyHistoryQueryController],
  providers: [ManagerAttendanceMonthlyHistoryRepository, ManagerAttendanceMonthlyHistoryService],
  exports: [ManagerAttendanceMonthlyHistoryService],
})
export class AttendanceMonthlyHistoryModule {}
