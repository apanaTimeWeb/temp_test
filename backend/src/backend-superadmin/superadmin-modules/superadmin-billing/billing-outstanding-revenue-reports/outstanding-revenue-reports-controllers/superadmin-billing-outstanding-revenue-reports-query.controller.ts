// RESPONSIBILITY: HTTP boundary of billing-outstanding-revenue-reports: serves GET /superadmin/billing/outstanding-revenue-reports; verifies the actor via guards and delegates to SuperadminBillingOutstandingRevenueReportsQueryService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminBillingOutstandingRevenueReportsQueryController -> SuperadminBillingOutstandingRevenueReportsQueryService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import {
  SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION,
  SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';
import { SuperadminBillingOutstandingRevenueReportsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-services/superadmin-billing-outstanding-revenue-reports-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - billing-outstanding-revenue-reports')
@Controller([SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX, `api/v1/${SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX}`])
export class SuperadminBillingOutstandingRevenueReportsQueryController {
  constructor(
    private readonly queryService: SuperadminBillingOutstandingRevenueReportsQueryService,
  ) {}

  @ApiOperation({ summary: 'GET billing-outstanding-revenue-reports (root)' })
  @Get()
  getProjection(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.queryService.execute(resolveVerifiedSuperadminActor(req));
  }
}
