// RESPONSIBILITY: Query controller for manager seat gap report (Rule 48).
import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_SEAT_GAP_RATE_TIER } from '../seat-gap-report-constants/manager-accounting-seat-gap-report.constants.ts';
import type { ManagerSeatGapReportRowDomain } from '../seat-gap-report-domain/manager-accounting-seat-gap-report.domain.ts';
import { ManagerSeatGapReportQueryDto } from '../seat-gap-report-dto/manager-accounting-seat-gap-report.dto.ts';
import { ManagerAccountingSeatGapReportService } from '../seat-gap-report-services/manager-accounting-seat-gap-report.service.ts';

@ApiTags('Manager Accounting - Seat Gap Report')
@Controller('api/v1/manager/accounts/seat-gap-report')
export class ManagerAccountingSeatGapReportQueryController {
  constructor(private readonly service: ManagerAccountingSeatGapReportService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEAT_GAP_RATE_TIER)
  @ApiOperation({ summary: 'Get shift-wise seat capacity vs occupancy revenue gap report' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getReport(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerSeatGapReportQueryDto,
  ): Promise<ApiSuccess<ManagerSeatGapReportRowDomain[]>> {
    return this.service.getReport(gymId, query.branchId);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEAT_GAP_RATE_TIER)
  @ApiOperation({ summary: 'Export seat gap revenue report as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerSeatGapReportQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query.branchId);
  }
}
