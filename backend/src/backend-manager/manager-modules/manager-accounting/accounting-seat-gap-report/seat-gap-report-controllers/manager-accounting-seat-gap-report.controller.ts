// RESPONSIBILITY: Query controller for manager seat gap report (Rules 9, 12, 48, 83, 116, 117).
// FLOW: HTTP GET -> ManagerAccountingSeatGapReportQueryController -> Service -> ApiSuccess | RAG projection

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { RequirePlanCapability } from '@/core/feature-governance/core-require-plan-capability.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import {
  MANAGER_SEAT_GAP_EXPORT_TIER,
  MANAGER_SEAT_GAP_RATE_TIER,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';
import { ManagerSeatGapReportQueryDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-dto/manager-accounting-seat-gap-report.dto.js';
import { mapManagerAccountingSeatGapReportListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-mappers/manager-accounting-seat-gap-report-rag.mapper.js';
import { ManagerAccountingSeatGapReportService } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-services/manager-accounting-seat-gap-report.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerSeatGapReportRowDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-domain/manager-accounting-seat-gap-report.domain.js';
import type {
  ManagerSeatGapActorContext,
  ManagerSeatGapExportResult,
  ManagerSeatGapLeadItem,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-types/manager-accounting-seat-gap-report.types.js';

interface ManagerQueryRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractActor(req?: ManagerQueryRequest): ManagerSeatGapActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Accounting - Seat Gap Report')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:accounting-seat-gap-report')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/accounts/seat-gap-report')
export class ManagerAccountingSeatGapReportQueryController {
  constructor(private readonly service: ManagerAccountingSeatGapReportService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEAT_GAP_RATE_TIER)
  @ApiOperation({ summary: 'Get shift-wise seat capacity vs occupancy revenue gap report' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated seat gap report rows' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async getReport(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerSeatGapReportQueryDto,
  ): Promise<ApiSuccess<ManagerSeatGapReportRowDomain[]> | unknown> {
    const res = await this.service.getReport(libraryId, query.branchId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAccountingSeatGapReportListToRag(res) : res;
  }

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEAT_GAP_RATE_TIER)
  @ApiOperation({ summary: 'List active branch shifts for seat gap filtering' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active branch shifts list' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  listShifts(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<Array<{ id: string; name: string; startTime: string; endTime: string }>>> {
    return this.service.listBranchShifts(libraryId, branchId, extractActor(req));
  }

  @Get('matching-leads')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEAT_GAP_RATE_TIER)
  @ApiOperation({ summary: 'List active waitlist enquiries matching vacant seat capacity gaps' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated matching waitlist leads' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async listMatchingLeads(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerSeatGapReportQueryDto,
  ): Promise<ApiSuccess<ManagerSeatGapLeadItem[]> | unknown> {
    const res = await this.service.listMatchingLeads(libraryId, query.branchId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAccountingSeatGapReportListToRag(res) : res;
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEAT_GAP_EXPORT_TIER)
  @ApiOperation({ summary: 'Export seat gap revenue report as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'CSV export payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerSeatGapReportQueryDto,
  ): Promise<ApiSuccess<ManagerSeatGapExportResult> | unknown> {
    const res = await this.service.exportCsv(libraryId, query.branchId, extractActor(req));
    return query.format === 'rag' ? mapManagerAccountingSeatGapReportListToRag(res) : res;
  }
}
