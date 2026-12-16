// RESPONSIBILITY: Query controller for seat gap & revenue loss reports (Rule 48).
// FLOW: HTTP request -> AdminAccountingSeatGapReportQueryController -> AdminAccountingSeatGapReportService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminAccountingSeatGapReportListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-mappers/admin-accounting-seat-gap-report-rag.mapper.js';
import { ADMIN_ACCOUNTING_SEAT_GAP_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-constants/admin-accounting-seat-gap-report.constants.js';
import { AdminAccountingSeatGapReportQueryDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-dto/admin-accounting-seat-gap-report.dto.js';
import { AdminAccountingSeatGapReportService } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-services/admin-accounting-seat-gap-report.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAccountingSeatGapSummaryDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-domain/admin-accounting-seat-gap-report.domain.js';

@ApiTags('Admin Accounting - Seat Gap Report')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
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
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async getSeatGapReport(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminAccountingSeatGapReportQueryDto,
  ): Promise<ApiSuccess<AdminAccountingSeatGapSummaryDomain> | unknown> {
    const res = await this.service.getSeatGapReport(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query?.branchId),
      query?.shift,
      query?.status,
      query?.search,
      query?.startDate,
      query?.endDate,
    );
    return query?.format === 'rag' ? mapAdminAccountingSeatGapReportListToRag([res.data]) : res;
  }
}
