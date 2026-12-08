// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, Headers, Post, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import {
  SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS,
  SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import { SuperadminUsageQuotaRequestsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-orchestrator.service.js';
import type { QuotaRequestsActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller(SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX)
export class SuperadminUsageQuotaRequestsCommandController {
  constructor(private readonly orchestrator: SuperadminUsageQuotaRequestsOrchestratorService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @Post('approve')
  approve(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.orchestrator.approve(this.extractActor(headers), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @Post('reject')
  reject(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.orchestrator.reject(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>): QuotaRequestsActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : Object.values(SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS);
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
