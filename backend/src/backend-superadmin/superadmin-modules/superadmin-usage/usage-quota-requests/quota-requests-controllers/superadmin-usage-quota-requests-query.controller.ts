// RESPONSIBILITY: HTTP boundary of usage-quota-requests: serves GET /superadmin/usage/quota-requests, GET /superadmin/usage/quota-requests/kpis; verifies the actor via guards and delegates to SuperadminUsageQuotaRequestsOrchestratorService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminUsageQuotaRequestsQueryController -> SuperadminUsageQuotaRequestsOrchestratorService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import {
  SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS,
  SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import { SuperadminUsageQuotaRequestsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-orchestrator.service.js';

import type { QuotaRequestsActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - usage-quota-requests')
@Controller([SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX, `api/v1/${SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX}`])
export class SuperadminUsageQuotaRequestsQueryController {
  constructor(private readonly orchestrator: SuperadminUsageQuotaRequestsOrchestratorService) {}

  @ApiOperation({ summary: 'GET usage-quota-requests (root)' })
  @ApiResponse({ status: 200, description: 'Quota requests list or RAG document retrieved.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('status') status?: string,
    @Query('format') format?: 'json' | 'rag',
  ) {
    return this.orchestrator.list(this.extractActor(req), { status, format });
  }

  @ApiOperation({ summary: 'GET usage-quota-requests (kpis)' })
  @ApiResponse({ status: 200, description: 'Quota requests KPIs retrieved.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get('kpis')
  kpis(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.orchestrator.kpis(this.extractActor(req));
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
