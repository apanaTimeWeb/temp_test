// RESPONSIBILITY: HTTP boundary of usage-quota-requests: serves POST /superadmin/usage/quota-requests/approve, POST /superadmin/usage/quota-requests/:id/approve, POST /superadmin/usage/quota-requests/reject, POST /superadmin/usage/quota-requests/:id/reject; verifies the actor via guards and delegates to SuperadminUsageQuotaRequestsOrchestratorService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminUsageQuotaRequestsCommandController -> SuperadminUsageQuotaRequestsOrchestratorService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import {
  SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS,
  SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import { SuperadminUsageQuotaRequestsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-orchestrator.service.js';

import type { QuotaRequestsActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - usage-quota-requests')
@Controller([SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX, `api/v1/${SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX}`])
export class SuperadminUsageQuotaRequestsCommandController {
  constructor(private readonly orchestrator: SuperadminUsageQuotaRequestsOrchestratorService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST usage-quota-requests (approve)' })
  @Post('approve')
  approve(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.orchestrator.approve(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST usage-quota-requests (:id/approve)' })
  @Post(':id/approve')
  approveById(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const payload = body && typeof body === 'object' ? { ...(body as Record<string, unknown>), requestId: id } : { requestId: id };
    return this.orchestrator.approve(this.extractActor(req), payload);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST usage-quota-requests (reject)' })
  @Post('reject')
  reject(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.orchestrator.reject(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST usage-quota-requests (:id/reject)' })
  @Post(':id/reject')
  rejectById(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const payload = body && typeof body === 'object' ? { ...(body as Record<string, unknown>), requestId: id } : { requestId: id };
    return this.orchestrator.reject(this.extractActor(req), payload);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
