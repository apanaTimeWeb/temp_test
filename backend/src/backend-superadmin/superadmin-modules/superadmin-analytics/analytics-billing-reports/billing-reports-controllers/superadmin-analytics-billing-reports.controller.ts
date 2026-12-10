// RESPONSIBILITY: HTTP boundary of analytics-billing-reports: serves GET /superadmin/analytics/billing-reports; verifies the actor via guards and delegates to SuperadminAnalyticsBillingReportsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminAnalyticsBillingReportsController -> SuperadminAnalyticsBillingReportsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminAnalyticsBillingReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - analytics-billing-reports')
@Controller(['superadmin/analytics/billing-reports', 'api/v1/superadmin/analytics/billing-reports'])
export class SuperadminAnalyticsBillingReportsController {
  constructor(private readonly service: SuperadminAnalyticsBillingReportsService) {}

  @ApiOperation({ summary: 'GET analytics-billing-reports (root)' })
  @Get()
  getReport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.service.getReport(resolveVerifiedSuperadminActor(req));
  }
}
