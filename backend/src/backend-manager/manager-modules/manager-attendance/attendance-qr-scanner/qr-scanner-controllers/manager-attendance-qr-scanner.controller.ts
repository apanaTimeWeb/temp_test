// RESPONSIBILITY: Query & Command controllers for manager QR attendance scanner (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_QR_SCANNER_RATE_TIERS } from '../qr-scanner-constants/manager-attendance-qr-scanner.constants.ts';
import type { ManagerQrScanResultDomain } from '../qr-scanner-domain/manager-attendance-qr-scanner.domain.ts';
import {
  ManagerQrScannerRecentQueryDto,
  ScanManagerQrAttendanceDto,
} from '../qr-scanner-dto/manager-attendance-qr-scanner.dto.ts';
import { ManagerAttendanceQrScannerService } from '../qr-scanner-services/manager-attendance-qr-scanner.service.ts';

@ApiTags('Manager Attendance - QR Scanner')
@Controller('api/v1/manager/attendance/qr-scanner')
export class ManagerAttendanceQrScannerQueryController {
  constructor(private readonly service: ManagerAttendanceQrScannerService) {}

  @Get('recent')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_QR_SCANNER_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List today recent QR check-in/check-out scans' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listRecentScans(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerQrScannerRecentQueryDto,
  ): Promise<ApiSuccess<ManagerQrScanResultDomain[]>> {
    return this.service.listRecentScans(gymId, query.branchId);
  }
}

@ApiTags('Manager Attendance - QR Scanner')
@Controller('api/v1/manager/attendance/qr-scanner')
export class ManagerAttendanceQrScannerCommandController {
  constructor(private readonly service: ManagerAttendanceQrScannerService) {}

  @Post('scan')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_QR_SCANNER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Process a member QR scan for check-in or check-out' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  processScan(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: ScanManagerQrAttendanceDto,
  ): Promise<ApiSuccess<ManagerQrScanResultDomain>> {
    return this.service.processScan(gymId, dto);
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_QR_SCANNER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Verify and process a member QR scan for check-in or check-out' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  verifyScan(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: ScanManagerQrAttendanceDto,
  ): Promise<ApiSuccess<ManagerQrScanResultDomain>> {
    return this.service.processScan(gymId, dto);
  }
}
