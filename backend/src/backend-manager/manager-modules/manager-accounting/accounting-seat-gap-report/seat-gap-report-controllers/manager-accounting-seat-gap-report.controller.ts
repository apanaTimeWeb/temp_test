// RESPONSIBILITY: Query controller for manager seat gap report (Rule 48).
// FLOW: HTTP request -> ManagerAccountingSeatGapReportQueryController -> ManagerAccountingSeatGapReportService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerAccountingSeatGapReportListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-mappers/manager-accounting-seat-gap-report-rag.mapper.js';
import { MANAGER_SEAT_GAP_RATE_TIER } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';
import { ManagerSeatGapReportQueryDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-dto/manager-accounting-seat-gap-report.dto.js';
import { ManagerAccountingSeatGapReportService } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-services/manager-accounting-seat-gap-report.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSeatGapReportRowDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-domain/manager-accounting-seat-gap-report.domain.js';

@ApiTags('Manager Accounting - Seat Gap Report')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/accounts/seat-gap-report')
export class ManagerAccountingSeatGapReportQueryController {
  constructor(private readonly service: ManagerAccountingSeatGapReportService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEAT_GAP_RATE_TIER)
  @ApiOperation({ summary: 'Get shift-wise seat capacity vs occupancy revenue gap report' })
  async getReport(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSeatGapReportQueryDto,
  ): Promise<ApiSuccess<ManagerSeatGapReportRowDomain[]> | unknown> {
    const res = await this.service.getReport(libraryId, query.branchId, query);
    if (query.format === 'rag') {
      return mapManagerAccountingSeatGapReportListToRag(res.data);
    }
    return res;
  }

  @Get('matching-leads')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEAT_GAP_RATE_TIER)
  @ApiOperation({ summary: 'List active waitlist enquiries matching vacant seat capacity gaps' })
  listMatchingLeads(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSeatGapReportQueryDto,
  ) {
    return this.service.listMatchingLeads(libraryId, query.branchId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEAT_GAP_RATE_TIER)
  @ApiOperation({ summary: 'Export seat gap revenue report as CSV' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSeatGapReportQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query.branchId);
  }
}
