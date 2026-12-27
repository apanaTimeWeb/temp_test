// RESPONSIBILITY: Query controller for staff attendance, roster & leave requests (Rule 48, 116).
// FLOW: HTTP request -> AdminStaffAttendanceQueryController -> AdminStaffAttendanceService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminStaffAttendanceListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-mappers/admin-staff-attendance-rag.mapper.js';
import { ADMIN_STAFF_ATTENDANCE_RATE_TIER } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-constants/admin-staff-attendance.constants.js';
import {
  AdminStaffAttendanceListQueryDto,
  AdminStaffAttendanceOptionsQueryDto,
  AdminStaffLeavesListQueryDto,
  AdminStaffRosterListQueryDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-dto/admin-staff-attendance-extra.dto.js';
import { AdminStaffAttendanceService } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-services/admin-staff-attendance.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminStaffAttendanceRecordDomain,
  AdminStaffAttendanceShiftOptionDomain,
  AdminStaffAttendanceStaffOptionDomain,
  AdminStaffLeaveRequestDomain,
  AdminStaffRosterSlotDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';

@ApiTags('Admin Staff - Attendance & Roster')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:staff-attendance')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller(['api/v1/admin/staff_attendance', 'api/v1/admin/staff/attendance'])
export class AdminStaffAttendanceQueryController {
  constructor(private readonly service: AdminStaffAttendanceService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'List daily staff attendance records' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'staffId', required: false })
  @ApiQuery({ name: 'attendanceDate', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff attendance listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or pagination parameters' })
  async listAttendance(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminStaffAttendanceListQueryDto,
  ): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    const res = await this.service.listAttendance(
      libraryId,
      authorizedBranchId,
      query?.staffId,
      query?.attendanceDate,
      query?.status,
      query,
    );
    if (query?.format === 'rag') {
      return mapAdminStaffAttendanceListToRag(res);
    }
    return res;
  }

  @Get('roster')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'List weekly staff shift roster slots' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff roster slots listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or pagination parameters' })
  listRoster(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminStaffRosterListQueryDto,
  ): Promise<ApiSuccess<AdminStaffRosterSlotDomain[]>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    return this.service.listRoster(libraryId, authorizedBranchId, query);
  }

  @Get('leaves')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'List staff leave requests' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Staff leave requests listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or pagination parameters' })
  listLeaves(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminStaffLeavesListQueryDto,
  ): Promise<ApiSuccess<AdminStaffLeaveRequestDomain[]>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    return this.service.listLeaves(libraryId, authorizedBranchId, query?.status, query);
  }

  @Get('staff-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'List active staff options for attendance/roster/leave forms' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active staff options listed successfully' })
  listStaffOptions(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminStaffAttendanceOptionsQueryDto,
  ): Promise<ApiSuccess<AdminStaffAttendanceStaffOptionDomain[]>> {
    return this.service.listStaffOptions(libraryId, resolveAuthorizedBranchId(tenantContext, query?.branchId));
  }

  @Get('shift-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'List active shift options from admin_shifts for attendance filters and roster forms' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active shift options listed successfully' })
  listShiftOptions(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminStaffAttendanceOptionsQueryDto,
  ): Promise<ApiSuccess<AdminStaffAttendanceShiftOptionDomain[]>> {
    return this.service.listShiftOptions(libraryId, resolveAuthorizedBranchId(tenantContext, query?.branchId));
  }
}
