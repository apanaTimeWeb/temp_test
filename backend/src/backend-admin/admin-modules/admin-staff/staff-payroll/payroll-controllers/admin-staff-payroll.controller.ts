// RESPONSIBILITY: Query & command controllers for staff payroll & salary slips (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_STAFF_PAYROLL_RATE_TIER } from '../payroll-constants/admin-staff-payroll.constants.ts';
import type { AdminStaffPayrollDomain } from '../payroll-domain/admin-staff-payroll.domain.ts';
import {
  AdminStaffPayrollCreateDto,
  AdminStaffPayrollDisburseDto,
} from '../payroll-dto/admin-staff-payroll.dto.ts';
import { AdminStaffPayrollService } from '../payroll-services/admin-staff-payroll.service.ts';

@ApiTags('Admin Staff - Payroll')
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
    @Headers('x-library-id') gymId?: string,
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
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    return this.service.getSlip(gymId, id);
  }
}

@ApiTags('Admin Staff - Payroll')
@Controller(['api/v1/admin/staff_payroll', 'api/v1/admin/staff/payroll'])
export class AdminStaffPayrollCommandController {
  constructor(private readonly service: AdminStaffPayrollService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'Create monthly payroll entry for a staff member' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createPayroll(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminStaffPayrollCreateDto,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    return this.service.createPayroll(gymId, body);
  }

  @Post('disburse')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_STAFF_PAYROLL_RATE_TIER)
  @ApiOperation({ summary: 'Mark a pending payroll entry as disbursed' })
  @ApiHeader({ name: 'x-library-id', required: true })
  disbursePayroll(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminStaffPayrollDisburseDto,
  ): Promise<ApiSuccess<AdminStaffPayrollDomain>> {
    return this.service.disbursePayroll(gymId, body);
  }
}
