// RESPONSIBILITY: Autonomous sub-module NestJS registration for attendance-qr-scanner (Rule 0A.2).
// FLOW: AttendanceQrScannerModule -> ManagerAttendanceModule
import { Module } from '@nestjs/common';
import {
  ManagerAttendanceQrScannerCommandController,
  ManagerAttendanceQrScannerQueryController,
} from './qr-scanner-controllers/manager-attendance-qr-scanner.controller.ts';
import { ManagerAttendanceQrScannerRepository } from './qr-scanner-repositories/manager-attendance-qr-scanner.repository.ts';
import { ManagerAttendanceQrScannerService } from './qr-scanner-services/manager-attendance-qr-scanner.service.ts';

@Module({
  controllers: [ManagerAttendanceQrScannerQueryController, ManagerAttendanceQrScannerCommandController],
  providers: [ManagerAttendanceQrScannerRepository, ManagerAttendanceQrScannerService],
  exports: [ManagerAttendanceQrScannerService],
})
export class AttendanceQrScannerModule {}
