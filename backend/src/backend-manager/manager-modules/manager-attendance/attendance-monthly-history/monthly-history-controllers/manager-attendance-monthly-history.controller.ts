// RESPONSIBILITY: Query controller for manager monthly attendance history (Rules 9, 12, 48, 83, 116, 117).
// FLOW: HTTP GET -> ManagerAttendanceMonthlyHistoryQueryController -> Service -> ApiSuccess | RAG projection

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
  MANAGER_MONTHLY_HISTORY_EXPORT_RATE_TIER,
  MANAGER_MONTHLY_HISTORY_RATE_TIER,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-constants/manager-attendance-monthly-history.constants.js';
import { ManagerAttendanceMonthlyHistoryQueryDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-dto/manager-attendance-monthly-history.dto.js';
import { mapManagerAttendanceMonthlyHistoryListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-mappers/manager-attendance-monthly-history-rag.mapper.js';
import { ManagerAttendanceMonthlyHistoryService } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-services/manager-attendance-monthly-history.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerStudentMonthlyAttendanceDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-domain/manager-attendance-monthly-history.domain.js';
import type {
  ManagerMonthlyHistoryActorContext,
  ManagerMonthlyHistoryExportResult,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-types/manager-attendance-monthly-history.types.js';

interface ManagerQueryRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractActor(req?: ManagerQueryRequest): ManagerMonthlyHistoryActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Attendance - Monthly History')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:attendance-monthly-history')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/attendance/monthly-history')
export class ManagerAttendanceMonthlyHistoryQueryController {
  constructor(private readonly service: ManagerAttendanceMonthlyHistoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MONTHLY_HISTORY_RATE_TIER)
  @ApiOperation({ summary: 'Get monthly attendance summary and daily calendar logs for members' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated monthly attendance summaries' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async getMonthlySummaries(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerAttendanceMonthlyHistoryQueryDto,
  ): Promise<ApiSuccess<ManagerStudentMonthlyAttendanceDomain[]> | unknown> {
    const res = await this.service.getMonthlySummaries(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAttendanceMonthlyHistoryListToRag(res) : res;
  }

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MONTHLY_HISTORY_RATE_TIER)
  @ApiOperation({ summary: 'List active branch shifts for monthly attendance filtering' })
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

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MONTHLY_HISTORY_EXPORT_RATE_TIER)
  @ApiOperation({ summary: 'Export monthly attendance summary as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'CSV export payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerAttendanceMonthlyHistoryQueryDto,
  ): Promise<ApiSuccess<ManagerMonthlyHistoryExportResult> | unknown> {
    const res = await this.service.exportCsv(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAttendanceMonthlyHistoryListToRag(res) : res;
  }
}
