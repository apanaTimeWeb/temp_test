// RESPONSIBILITY: Query controller for manager absentee report (Rules 9, 12, 48, 83, 116, 117).
// FLOW: HTTP GET -> ManagerAttendanceAbsenteeReportQueryController -> Service -> ApiSuccess | RAG projection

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

import { MANAGER_ABSENTEE_REPORT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-constants/manager-attendance-absentee-report.constants.js';
import { ManagerAbsenteeReportQueryDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-dto/manager-attendance-absentee-report.dto.js';
import { mapManagerAttendanceAbsenteeReportListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-mappers/manager-attendance-absentee-report-rag.mapper.js';
import { ManagerAttendanceAbsenteeReportService } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-services/manager-attendance-absentee-report.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerAbsenteeReportRowDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-domain/manager-attendance-absentee-report.domain.js';
import type {
  ManagerAbsenteeActorContext,
  ManagerAbsenteeExportResult,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-types/manager-attendance-absentee-report.types.js';

interface ManagerQueryRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractActor(req?: ManagerQueryRequest): ManagerAbsenteeActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Attendance - Absentee Report')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:attendance-absentee-report')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/attendance/absentee-report')
export class ManagerAttendanceAbsenteeReportQueryController {
  constructor(private readonly service: ManagerAttendanceAbsenteeReportService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List consecutive absentee members with parent contact and notification status' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated absentee report' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async listAbsentees(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerAbsenteeReportQueryDto,
  ): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain[]> | unknown> {
    const res = await this.service.listAbsentees(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAttendanceAbsenteeReportListToRag(res) : res;
  }

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active branch shifts for absentee filtering' })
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
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.EXPORT)
  @ApiOperation({ summary: 'Export consecutive absentee report as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'CSV export payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerAbsenteeReportQueryDto,
  ): Promise<ApiSuccess<ManagerAbsenteeExportResult> | unknown> {
    const res = await this.service.exportCsv(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAttendanceAbsenteeReportListToRag(res) : res;
  }
}
