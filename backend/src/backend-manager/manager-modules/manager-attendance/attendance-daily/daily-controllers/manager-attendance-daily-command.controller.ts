// RESPONSIBILITY: Command controller for manager daily attendance (Rules 0G, 9, 12, 48, 83, 103, 116).
// FLOW: HTTP POST -> ManagerAttendanceDailyCommandController -> Service -> ApiSuccess

import { Body, Controller, HttpCode, HttpStatus, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_ATTENDANCE_DAILY_RATE_TIERS } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';
import {
  BulkMarkManagerDailyAttendanceDto,
  MarkManagerDailyAttendanceDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-dto/manager-attendance-daily.dto.js';
import { ManagerAttendanceDailyService } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-services/manager-attendance-daily.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerAttendanceDailyRecordDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-domain/manager-attendance-daily.domain.js';
import type { ManagerAttendanceDailyActorContext } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-types/manager-attendance-daily.types.js';

interface ManagerCommandRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractVerifiedActor(req?: ManagerCommandRequest): ManagerAttendanceDailyActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Attendance - Daily')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:attendance-daily')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/attendance/daily')
export class ManagerAttendanceDailyCommandController {
  constructor(private readonly service: ManagerAttendanceDailyService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @Post('mark')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_DAILY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark or update daily attendance for a single member' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Daily attendance record updated' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Member not found in tenant/branch scope' })
  markAttendance(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Body() dto: MarkManagerDailyAttendanceDto,
  ): Promise<ApiSuccess<ManagerAttendanceDailyRecordDomain>> {
    return this.service.markAttendance(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @Post('bulk-mark')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_DAILY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Bulk mark daily attendance for up to 200 members in a single transaction' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Bulk attendance updated' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'One or more members not found in tenant/branch scope' })
  bulkMarkAttendance(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Body() dto: BulkMarkManagerDailyAttendanceDto,
  ): Promise<ApiSuccess<ManagerAttendanceDailyRecordDomain[]>> {
    return this.service.bulkMarkAttendance(libraryId, dto, extractVerifiedActor(req));
  }
}
