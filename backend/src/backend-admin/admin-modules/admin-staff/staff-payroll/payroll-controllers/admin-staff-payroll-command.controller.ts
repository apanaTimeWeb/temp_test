// RESPONSIBILITY: Query & command controllers for staff payroll & salary slips (Rule 48).
// FLOW: HTTP request -> AdminStaffPayrollCommandController -> AdminStaffPayrollService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_STAFF_PAYROLL_RATE_TIER } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-constants/admin-staff-payroll.constants.js';
import {
  AdminStaffPayrollCreateDto,
  AdminStaffPayrollDisburseDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-dto/admin-staff-payroll.dto.js';
import { AdminStaffPayrollService } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-services/admin-staff-payroll.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminStaffPayrollDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';

function extractActorId(req?: { user?: { userId?: string; sub?: string; id?: string } }): string | undefined {
  return req?.user?.userId ?? req?.user?.sub ?? req?.user?.id;
}

@ApiTags('Admin Staff - Payroll')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller(['api/v1/admin/staff_payroll', 'api/v1/admin/staff/payroll'])
export class AdminStaffPayrollCommandController {
  constructor(private readonly service: AdminStaffPayrollService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'Create monthly payroll entry for a staff member' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createPayroll(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminStaffPayrollCreateDto,
    @Req() req?: { user?: { userId?: string; sub?: string; id?: string } },
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createPayroll(libraryId, payload, extractActorId(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('disburse')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'Mark a pending payroll entry as disbursed' })
  @ApiHeader({ name: 'x-library-id', required: true })
  disbursePayroll(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminStaffPayrollDisburseDto,
    @Req() req?: { user?: { userId?: string; sub?: string; id?: string } },
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    return this.service.disbursePayroll(libraryId, body, tenantContext?.branchId, extractActorId(req));
  }
}
