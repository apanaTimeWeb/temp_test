// RESPONSIBILITY: Read-only controller for manager staff attendance supporting canonical JSON and ?format=rag projections (S23 #1b, Rule 117).
// FLOW: HTTP GET -> ManagerAttendanceStaffQueryController -> Service -> ApiSuccess | text/markdown

import { Controller, Get, HttpCode, HttpStatus, Query, Req, Res, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId, type ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import {
  MANAGER_ATTENDANCE_STAFF_RATE_TIERS,
  type ManagerStaffAttendanceActor,
  type ManagerStaffAttendanceRecord,
  type ManagerStaffLeaveRecord,
  type ManagerStaffRosterItem,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-constants/manager-attendance-staff.constants.js';
import {
  ManagerStaffAttendanceQueryDto,
  ManagerStaffListQueryDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-dto/manager-attendance-staff.dto.js';
import {
  mapManagerStaffAttendanceToRag,
  mapManagerStaffLeavesToRag,
  mapManagerStaffRosterToRag,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-mappers/manager-attendance-staff-rag.mapper.js';
import { ManagerAttendanceStaffService } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-services/manager-attendance-staff.service.js';
import type { Response } from 'express';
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
export class ManagerAttendanceStaffQueryController {
  constructor(private readonly service: ManagerAttendanceStaffService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_STAFF_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List staff attendance records for a date in the manager branch' })
  async listAttendance(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ReqWithTenant,
    @Query() query: ManagerStaffAttendanceQueryDto,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<ApiSuccess<ManagerStaffAttendanceRecord[]> | string> {
    const result = await this.service.listAttendance(libraryId, query, getActor(req));
    if (query.format === 'rag') {
      res?.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return mapManagerStaffAttendanceToRag(result.data);
    }
    return result;
  }

  @Get('roster')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_STAFF_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active staff roster for the manager branch' })
  async listRoster(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ReqWithTenant,
    @Query() query: ManagerStaffListQueryDto,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<ApiSuccess<ManagerStaffRosterItem[]> | string> {
    const result = await this.service.listRoster(libraryId, query, getActor(req));
    if (query.format === 'rag') {
      res?.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return mapManagerStaffRosterToRag(result.data);
    }
    return result;
  }

  @Get('leaves')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_STAFF_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List staff leave requests for the manager branch' })
  async listLeaves(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ReqWithTenant,
    @Query() query: ManagerStaffListQueryDto,
    @Res({ passthrough: true }) res?: Response,
  ): Promise<ApiSuccess<ManagerStaffLeaveRecord[]> | string> {
    const result = await this.service.listLeaves(libraryId, query, getActor(req));
    if (query.format === 'rag') {
      res?.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      return mapManagerStaffLeavesToRag(result.data);
    }
    return result;
  }
}
