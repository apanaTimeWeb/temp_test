// RESPONSIBILITY: Command controller for staff attendance, roster & leave requests (Rule 48, 116).
// FLOW: HTTP request -> AdminStaffAttendanceCommandController -> AdminStaffAttendanceService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_STAFF_ATTENDANCE_RATE_TIER } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-constants/admin-staff-attendance.constants.js';
import {
  AdminStaffAttendanceMarkDto,
  AdminStaffAttendanceRegularizeDto,
  AdminStaffRosterUpsertDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-dto/admin-staff-attendance.dto.js';
import {
  AdminStaffLeaveCreateDto,
  AdminStaffLeaveDecisionDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-dto/admin-staff-attendance-extra.dto.js';
import { AdminStaffAttendanceService } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-services/admin-staff-attendance.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminStaffAttendanceRecordDomain,
  AdminStaffLeaveRequestDomain,
  AdminStaffRosterSlotDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';
import type { AdminStaffAttendanceActor } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-types/admin-staff-attendance.types.js';

interface AuthenticatedAttendanceRequest {
  readonly user?: {
    readonly actorId?: string;
    readonly sub?: string;
    readonly role?: string;
    readonly roles?: string[];
  };
}

function extractActor(req?: AuthenticatedAttendanceRequest): AdminStaffAttendanceActor {
  return {
    actorId: req?.user?.actorId ?? req?.user?.sub,
    actorRole: req?.user?.role ?? req?.user?.roles?.[0] ?? AdminRole.ADMIN,
  };
}

@ApiTags('Admin Staff - Attendance & Roster')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:staff-attendance')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller(['api/v1/admin/staff_attendance', 'api/v1/admin/staff/attendance'])
export class AdminStaffAttendanceCommandController {
  constructor(private readonly service: AdminStaffAttendanceService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'Mark or update daily staff attendance' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Attendance marked successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid attendance payload or staff ownership mismatch' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  markAttendance(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminStaffAttendanceMarkDto,
    @Req() req?: AuthenticatedAttendanceRequest,
  ): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.markAttendance(libraryId, scopedBody, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Post('regularize')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'Regularize a staff attendance entry with audit note' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Attendance regularized successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid regularization payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  regularizeAttendance(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminStaffAttendanceRegularizeDto,
    @Req() req?: AuthenticatedAttendanceRequest,
  ): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.regularizeAttendance(libraryId, scopedBody, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Post('roster')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'Assign weekly shift roster slot for staff member' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Roster slot created successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid roster payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  createRosterSlot(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminStaffRosterUpsertDto,
    @Req() req?: AuthenticatedAttendanceRequest,
  ): Promise<ApiSuccess<AdminStaffRosterSlotDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createRosterSlot(libraryId, scopedBody, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Post('leaves')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'Submit a staff leave request' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Leave request created successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid leave request payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  createLeaveRequest(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminStaffLeaveCreateDto,
    @Req() req?: AuthenticatedAttendanceRequest,
  ): Promise<ApiSuccess<AdminStaffLeaveRequestDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createLeaveRequest(libraryId, scopedBody, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Patch('leaves/:id/decision')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_ATTENDANCE_RATE_TIER)
  @ApiOperation({ summary: 'Approve or reject a staff leave request' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Leave request decided successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Leave request not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Leave request has already been decided' })
  decideLeaveRequest(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminStaffLeaveDecisionDto,
    @Req() req?: AuthenticatedAttendanceRequest,
  ): Promise<ApiSuccess<AdminStaffLeaveRequestDomain>> {
    return this.service.decideLeaveRequest(libraryId, id, body, tenantContext?.branchId, extractActor(req));
  }
}
