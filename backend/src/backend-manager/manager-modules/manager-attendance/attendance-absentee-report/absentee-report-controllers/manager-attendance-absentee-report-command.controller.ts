// RESPONSIBILITY: Command controller for manager absentee report (Rules 0G, 9, 12, 48, 83, 103, 116).
// FLOW: HTTP POST/PATCH -> ManagerAttendanceAbsenteeReportCommandController -> Service -> ApiSuccess

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_ABSENTEE_REPORT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-constants/manager-attendance-absentee-report.constants.js';
import {
  ManagerAbsenteeReportQueryDto,
  NotifyAbsenteeParentDto,
  SetAbsenteeExcusedLeaveDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-dto/manager-attendance-absentee-report.dto.js';
import { ManagerAttendanceAbsenteeReportService } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-services/manager-attendance-absentee-report.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerAbsenteeReportRowDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-domain/manager-attendance-absentee-report.domain.js';
import type { ManagerAbsenteeActorContext } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-types/manager-attendance-absentee-report.types.js';

interface ManagerCommandRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractVerifiedActor(req?: ManagerCommandRequest): ManagerAbsenteeActorContext {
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
export class ManagerAttendanceAbsenteeReportCommandController {
  constructor(private readonly service: ManagerAttendanceAbsenteeReportService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @Post('send-alerts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Send batch parent notifications for up to 100 unnotified absentees' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Batch notification count recorded' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  sendAlerts(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Query() query: ManagerAbsenteeReportQueryDto,
  ): Promise<ApiSuccess<{ notifiedCount: number }>> {
    return this.service.sendAlerts(libraryId, query, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @ApiParam({ name: 'memberId', description: 'Member UUID' })
  @Post(':memberId/notify-parent')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark parent notified for a consecutive absentee member' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Parent notification recorded' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Member not found in tenant/branch scope' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  notifyParent(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @Body() dto: NotifyAbsenteeParentDto,
  ): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain>> {
    return this.service.notifyParent(libraryId, memberId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @ApiParam({ name: 'memberId', description: 'Member UUID' })
  @Patch(':memberId/excused-leave')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ABSENTEE_REPORT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Persist excused leave or revoke excused status for an absentee member' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Excused leave status updated' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Member not found in tenant/branch scope' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  setExcusedLeave(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @Body() dto: SetAbsenteeExcusedLeaveDto,
  ): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain>> {
    return this.service.setExcusedLeave(libraryId, memberId, dto, extractVerifiedActor(req));
  }
}
