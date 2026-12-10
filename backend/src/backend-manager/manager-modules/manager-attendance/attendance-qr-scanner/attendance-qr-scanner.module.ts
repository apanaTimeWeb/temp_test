// RESPONSIBILITY: Autonomous sub-module NestJS registration for attendance-qr-scanner (Rule 0A.2).
// FLOW: manager domain aggregator module -> AttendanceQrScannerModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerAttendanceQrScannerQueryController } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-controllers/manager-attendance-qr-scanner-query.controller.js';
import { ManagerAttendanceQrScannerCommandController } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-controllers/manager-attendance-qr-scanner-command.controller.js';
import { ManagerAttendanceQrScannerRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner.repository.js';
import { ManagerAttendanceQrScannerService } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-services/manager-attendance-qr-scanner.service.js';

@Module({
  controllers: [ManagerAttendanceQrScannerQueryController, ManagerAttendanceQrScannerCommandController],
  providers: [ManagerAttendanceQrScannerRepository, ManagerAttendanceQrScannerService],
  exports: [ManagerAttendanceQrScannerService],
})
export class AttendanceQrScannerModule {}
