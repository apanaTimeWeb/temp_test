// RESPONSIBILITY: Query & Command controllers for manager QR attendance scanner (Rule 48).
// FLOW: HTTP request -> ManagerAttendanceQrScannerCommandController -> ManagerAttendanceQrScannerService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerAttendanceQrScannerListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-mappers/manager-attendance-qr-scanner-rag.mapper.js';
import { MANAGER_QR_SCANNER_RATE_TIERS } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-constants/manager-attendance-qr-scanner.constants.js';
import {
  ManagerQrScannerRecentQueryDto,
  ScanManagerQrAttendanceDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-dto/manager-attendance-qr-scanner.dto.js';
import { ManagerAttendanceQrScannerService } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-services/manager-attendance-qr-scanner.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerQrScanResultDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-domain/manager-attendance-qr-scanner.domain.js';

@ApiTags('Manager Attendance - QR Scanner')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/attendance/qr-scanner')
export class ManagerAttendanceQrScannerCommandController {
  constructor(private readonly service: ManagerAttendanceQrScannerService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('scan')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_QR_SCANNER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Process a member QR scan for check-in or check-out' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  processScan(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: ScanManagerQrAttendanceDto,
  ): Promise<ApiSuccess<ManagerQrScanResultDomain>> {
    return this.service.processScan(libraryId, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_QR_SCANNER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Verify and process a member QR scan for check-in or check-out' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  verifyScan(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: ScanManagerQrAttendanceDto,
  ): Promise<ApiSuccess<ManagerQrScanResultDomain>> {
    return this.service.processScan(libraryId, dto);
  }
}
