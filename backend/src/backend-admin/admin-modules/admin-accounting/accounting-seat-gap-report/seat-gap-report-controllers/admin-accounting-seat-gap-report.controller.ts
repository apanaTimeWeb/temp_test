// RESPONSIBILITY: Query controller for seat gap & revenue loss reports (Rule 48).
import { Controller, Get, Headers, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_ACCOUNTING_SEAT_GAP_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-constants/admin-accounting-seat-gap-report.constants.js';
import type { AdminAccountingSeatGapSummaryDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-domain/admin-accounting-seat-gap-report.domain.js';
import { AdminAccountingSeatGapReportService } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-services/admin-accounting-seat-gap-report.service.js';

@ApiTags('Admin Accounting - Seat Gap Report')
@Controller('api/v1/admin/accounting/reports/seat-gap')
export class AdminAccountingSeatGapReportQueryController {
  constructor(private readonly service: AdminAccountingSeatGapReportService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SEAT_GAP_RATE_TIER)
  @ApiOperation({ summary: 'Get vacant/maintenance seat gap days and estimated revenue loss' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'shift', required: false })
  @ApiQuery({ name: 'status', required: false, enum: ['all', 'vacant', 'maintenance'] })
  getSeatGapReport(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('shift') shift?: string,
    @Query('status') status?: string,
  ): Promise<ApiSuccess<AdminAccountingSeatGapSummaryDomain>> {
    return this.service.getSeatGapReport(gymId, branchId, shift, status);
  }
}
