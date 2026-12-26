// RESPONSIBILITY: Command controller for manager staff attendance punch/leave mutations (S23 #1b).
// FLOW: HTTP POST -> IdempotencyInterceptor -> ManagerAttendanceStaffCommandController -> Service

import { Body, Controller, HttpCode, HttpStatus, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId, type ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import {
  MANAGER_ATTENDANCE_STAFF_RATE_TIERS,
  type ManagerStaffAttendanceActor,
  type ManagerStaffAttendanceRecord,
  type ManagerStaffLeaveRecord,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-constants/manager-attendance-staff.constants.js';
import {
  ManagerStaffLeaveCreateDto,
  ManagerStaffPunchDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-dto/manager-attendance-staff.dto.js';
import { ManagerAttendanceStaffService } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-services/manager-attendance-staff.service.js';
import type { ApiSuccess } from '@/core/types/api-response.types.js';

interface ReqWithTenant {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; role?: string; roles?: string[] };
}

function getActor(req?: ReqWithTenant): ManagerStaffAttendanceActor {
  const roles = req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined);
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    actorRole: roles?.[0] ?? req?.user?.role,
    roles,
  };
}

@ApiTags('Manager Attendance - Staff')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:attendance-staff')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/attendance/staff')
export class ManagerAttendanceStaffCommandController {
  constructor(private readonly service: ManagerAttendanceStaffService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @Post('punch')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_STAFF_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Check in, check out, or mark attendance for a branch staff member' })
  punchOrMark(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ReqWithTenant,
    @Body() dto: ManagerStaffPunchDto,
  ): Promise<ApiSuccess<ManagerStaffAttendanceRecord>> {
    return this.service.punchOrMark(libraryId, dto, getActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @Post('leaves')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_STAFF_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Submit a staff leave request within the manager branch' })
  createLeaveRequest(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ReqWithTenant,
    @Body() dto: ManagerStaffLeaveCreateDto,
  ): Promise<ApiSuccess<ManagerStaffLeaveRecord>> {
    return this.service.createLeaveRequest(libraryId, dto, getActor(req));
  }
}
