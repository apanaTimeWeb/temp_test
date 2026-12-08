// RESPONSIBILITY: Query & command controllers for staff payroll & salary slips (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapAdminStaffPayrollListToRag } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-mappers/admin-staff-payroll-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_STAFF_PAYROLL_RATE_TIER } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-constants/admin-staff-payroll.constants.js';
import type { AdminStaffPayrollDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';
import {
  AdminStaffPayrollCreateDto,
  AdminStaffPayrollDisburseDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-dto/admin-staff-payroll.dto.js';
import { AdminStaffPayrollService } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-services/admin-staff-payroll.service.js';

@ApiTags('Admin Staff - Payroll')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller(['api/v1/admin/staff_payroll', 'api/v1/admin/staff/payroll'])
export class AdminStaffPayrollQueryController {
  constructor(private readonly service: AdminStaffPayrollService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'List monthly staff payroll entries' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'payrollMonth', required: false, description: 'YYYY-MM' })
  @ApiQuery({ name: 'status', required: false })
  listPayrolls(
    @AdminTenantId() gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('payrollMonth') payrollMonth?: string,
    @Query('status') status?: string,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain[]>> {
    return this.service.listPayrolls(gymId, branchId, payrollMonth, status);
  }

  @Get(':id/slip')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'Get formatted salary slip details for a payroll record' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  getSlip(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    return this.service.getSlip(gymId, id);
  }
}

@ApiTags('Admin Staff - Payroll')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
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
    @AdminTenantId() gymId: string | undefined,
    @Body() body: AdminStaffPayrollCreateDto,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    return this.service.createPayroll(gymId, body);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('disburse')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'Mark a pending payroll entry as disbursed' })
  @ApiHeader({ name: 'x-library-id', required: true })
  disbursePayroll(
    @AdminTenantId() gymId: string | undefined,
    @Body() body: AdminStaffPayrollDisburseDto,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    return this.service.disbursePayroll(gymId, body);
  }
}
