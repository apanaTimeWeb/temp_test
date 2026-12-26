// RESPONSIBILITY: Read-only controller for manager staff attendance (S23 #1b).
// FLOW: HTTP GET -> ManagerAttendanceStaffQueryController -> Service

import { Controller, Get, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId, type ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import {
  MANAGER_ATTENDANCE_STAFF_RATE_TIERS,
  type ManagerStaffAttendanceActor,
  type ManagerStaffAttendanceRecord,
  type ManagerStaffLeaveRecord,
  type ManagerStaffRosterItem,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-constants/manager-attendance-staff.constants.js';
import { ManagerStaffAttendanceQueryDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-dto/manager-attendance-staff.dto.js';
import { ManagerAttendanceStaffService } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-services/manager-attendance-staff.service.js';
import type { ApiSuccess } from '@/core/types/api-response.types.js';

interface ReqWithTenant {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; role?: string; roles?: string[] };
}

function getActor(req?: ReqWithTenant): ManagerStaffAttendanceActor {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Attendance - Staff')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/attendance/staff')
export class ManagerAttendanceStaffQueryController {
  constructor(private readonly service: ManagerAttendanceStaffService) {}

  @Get()
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_STAFF_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List staff attendance records for a date in the manager branch' })
  listAttendance(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ReqWithTenant,
    @Query() query: ManagerStaffAttendanceQueryDto,
  ): Promise<ApiSuccess<ManagerStaffAttendanceRecord[]>> {
    return this.service.listAttendance(libraryId, query.date, getActor(req));
  }

  @Get('roster')
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_STAFF_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active staff roster for the manager branch' })
  listRoster(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ReqWithTenant,
  ): Promise<ApiSuccess<ManagerStaffRosterItem[]>> {
    return this.service.listRoster(libraryId, getActor(req));
  }

  @Get('leaves')
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_STAFF_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List staff leave requests for the manager branch' })
  listLeaves(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ReqWithTenant,
  ): Promise<ApiSuccess<ManagerStaffLeaveRecord[]>> {
    return this.service.listLeaves(libraryId, getActor(req));
  }
}
