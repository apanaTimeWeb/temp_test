import { Body, Controller, Get, Headers, Post, Query } from '@nestjs/common';
import {
  SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS,
  SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import { SuperadminUsageQuotaRequestsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-orchestrator.service.js';
import type { QuotaRequestsActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

@Controller(SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX)
export class SuperadminUsageQuotaRequestsQueryController {
  constructor(private readonly orchestrator: SuperadminUsageQuotaRequestsOrchestratorService) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query('status') status?: string,
    @Query('format') format?: 'json' | 'rag',
  ) {
    return this.orchestrator.list(this.extractActor(headers), { status, format });
  }

  @Get('kpis')
  kpis(@Headers() headers: Record<string, string | undefined>) {
    return this.orchestrator.kpis(this.extractActor(headers));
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

@Controller(SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTE_PREFIX)
export class SuperadminUsageQuotaRequestsCommandController {
  constructor(private readonly orchestrator: SuperadminUsageQuotaRequestsOrchestratorService) {}

  @Post('approve')
  approve(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.orchestrator.approve(this.extractActor(headers), body);
  }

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
