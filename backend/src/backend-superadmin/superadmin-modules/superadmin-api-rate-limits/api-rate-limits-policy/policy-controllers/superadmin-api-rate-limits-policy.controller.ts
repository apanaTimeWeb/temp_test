import { Body, Controller, Get, Headers, Put } from '@nestjs/common';
import { SuperadminApiRateLimitsPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-services/superadmin-api-rate-limits-policy.service.js';

@Controller('superadmin/api-rate-limits/policy')
export class SuperadminApiRateLimitsPolicyQueryController {
  constructor(private readonly service: SuperadminApiRateLimitsPolicyService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.api_rate_limits.view', 'superadmin.api_rate_limits.manage'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/api-rate-limits/policy')
export class SuperadminApiRateLimitsPolicyCommandController {
  constructor(private readonly service: SuperadminApiRateLimitsPolicyService) {}

  @Put()
  upsert(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.upsert(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.api_rate_limits.view', 'superadmin.api_rate_limits.manage'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
