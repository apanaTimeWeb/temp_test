// RESPONSIBILITY: Command controller for staff payroll creation and disbursal (Rule 48, 116).
// FLOW: HTTP request -> AdminStaffPayrollCommandController -> AdminStaffPayrollService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_STAFF_PAYROLL_RATE_TIER } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-constants/admin-staff-payroll.constants.js';
import {
  AdminStaffPayrollCreateDto,
  AdminStaffPayrollDisburseDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-dto/admin-staff-payroll.dto.js';
import { AdminStaffPayrollUpdateStatusDto } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-dto/admin-staff-payroll-status.dto.js';
import { AdminStaffPayrollUnauthorizedException } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-exceptions/admin-staff-payroll.exceptions.js';
import { AdminStaffPayrollService } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-services/admin-staff-payroll.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminStaffPayrollDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';
import type { AdminStaffPayrollActor } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-types/admin-staff-payroll.types.js';

interface AuthenticatedPayrollRequest {
  readonly user?: {
    readonly actorId?: string;
    readonly userId?: string;
    readonly sub?: string;
    readonly id?: string;
    readonly role?: string;
    readonly roles?: string[];
  };
}

function extractActor(req?: AuthenticatedPayrollRequest): AdminStaffPayrollActor {
  const rawRole = req?.user?.role ?? req?.user?.roles?.[0];
  const actorRole = typeof rawRole === 'string' ? rawRole.trim().toUpperCase() : undefined;
  if (!actorRole || (actorRole !== AdminRole.ADMIN && actorRole !== AdminRole.LIBRARY_OWNER)) {
    throw new AdminStaffPayrollUnauthorizedException('Valid authenticated actor role is required');
  }
  return {
    actorId: req?.user?.actorId ?? req?.user?.userId ?? req?.user?.sub ?? req?.user?.id,
    actorRole,
  };
}

@ApiTags('Admin Staff - Payroll')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:staff-payroll')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller(['api/v1/admin/staff_payroll', 'api/v1/admin/staff/payroll'])
export class AdminStaffPayrollCommandController {
  constructor(private readonly service: AdminStaffPayrollService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'Create monthly payroll entry for a staff member' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Payroll entry created successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payroll payload or negative net salary' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate payroll for staff and month' })
  createPayroll(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminStaffPayrollCreateDto,
    @Req() req?: AuthenticatedPayrollRequest,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createPayroll(libraryId, payload, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @Post('disburse')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'Mark a pending payroll entry as disbursed with balanced double-entry ledger' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Payroll disbursed successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Payroll entry not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Payroll entry is not PENDING' })
  disbursePayroll(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminStaffPayrollDisburseDto,
    @Req() req?: AuthenticatedPayrollRequest,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    return this.service.disbursePayroll(libraryId, body, tenantContext?.branchId, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'Hold or release a payroll entry (strictly PENDING <-> ON_HOLD)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Payroll status updated successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid status transition payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Payroll entry not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Disbursed/paid payroll or no-op same status' })
  updateStatus(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminStaffPayrollUpdateStatusDto,
    @Req() req?: AuthenticatedPayrollRequest,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    return this.service.updatePayrollStatus(libraryId, id, body, tenantContext?.branchId, extractActor(req));
  }
}
