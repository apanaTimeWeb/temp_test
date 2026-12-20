// RESPONSIBILITY: HTTP command boundary for billing-outstanding-revenue-reports: applies persistent late-fee penalties with RBAC, idempotency, and validation.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminIdempotencyInterceptor -> SuperadminValidationPipe -> SuperadminBillingOutstandingRevenueReportsCommandController

import { Body, Controller, HttpStatus, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';
import { SuperadminBillingOutstandingRevenueReportsLateFeeRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-dto/superadmin-billing-outstanding-revenue-reports-late-fee-request.dto.js';
import type { AppliedLateFeeRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-write.repository.js';
import { SuperadminBillingOutstandingRevenueReportsCommandService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-services/superadmin-billing-outstanding-revenue-reports-command.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - billing-outstanding-revenue-reports')
@Controller([
  SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX,
  `api/v1/${SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX}`,
])
export class SuperadminBillingOutstandingRevenueReportsCommandController {
  constructor(
    private readonly commandService: SuperadminBillingOutstandingRevenueReportsCommandService,
  ) {}

  @ApiOperation({ summary: 'POST billing-outstanding-revenue-reports (late-fee)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Late fee applied to overdue invoice.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid late fee payload or missing Idempotency-Key.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Invoice not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post('late-fee')
  async applyLateFee(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: SuperadminBillingOutstandingRevenueReportsLateFeeRequestDto,
  ): Promise<AppliedLateFeeRecord> {
    return this.commandService.applyLateFee(resolveVerifiedSuperadminActor(req), body);
  }
}
