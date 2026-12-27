// RESPONSIBILITY: Query controller for monthly staff payroll listings and salary slips (Rule 48, 116).
// FLOW: HTTP request -> AdminStaffPayrollQueryController -> AdminStaffPayrollService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminStaffPayrollListToRag, mapAdminStaffPayrollToRag } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-mappers/admin-staff-payroll-rag.mapper.js';
import { ADMIN_STAFF_PAYROLL_RATE_TIER } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-constants/admin-staff-payroll.constants.js';
import { AdminStaffPayrollListQueryDto, AdminStaffPayrollOptionsQueryDto } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-dto/admin-staff-payroll.dto.js';
import { AdminStaffPayrollService } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-services/admin-staff-payroll.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminStaffPayrollDomain, AdminStaffPayrollStaffOptionDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';

@ApiTags('Admin Staff - Payroll')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:staff-payroll')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller(['api/v1/admin/staff_payroll', 'api/v1/admin/staff/payroll'])
export class AdminStaffPayrollQueryController {
  constructor(private readonly service: AdminStaffPayrollService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'List monthly staff payroll entries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'payrollMonth', required: false, description: 'YYYY-MM' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Payroll entries listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or pagination parameters' })
  async listPayrolls(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminStaffPayrollListQueryDto,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain[]> | unknown> {
    const res = await this.service.listPayrolls(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query?.branchId),
      query?.payrollMonth,
      query?.status,
      query,
    );
    return query?.format === 'rag' ? mapAdminStaffPayrollListToRag(res) : res;
  }

  @Get('staff-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'List active staff options with base salary for payroll creation' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active staff options listed successfully' })
  listStaffOptions(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminStaffPayrollOptionsQueryDto,
  ): Promise<ApiSuccess<AdminStaffPayrollStaffOptionDomain[]>> {
    return this.service.listStaffOptions(libraryId, resolveAuthorizedBranchId(tenantContext, query?.branchId));
  }

  @Get(':id/slip')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'Get formatted salary slip details for a payroll record' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Salary slip retrieved successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Payroll entry not found' })
  async getSlip(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain> | unknown> {
    const res = await this.service.getSlip(libraryId, id, tenantContext?.branchId);
    return format === 'rag' ? { ...res, format: 'rag', data: mapAdminStaffPayrollToRag(res.data) } : res;
  }
}
