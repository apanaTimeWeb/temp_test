import { Body, Controller, Get, Headers, Put } from '@nestjs/common';
import { SuperadminIntegrationEntitlementsPlanAccessService } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-services/superadmin-integration-entitlements-plan-access.service.js';

@Controller('superadmin/integration-entitlements/plan-access')
export class SuperadminIntegrationEntitlementsPlanAccessQueryController {
  constructor(private readonly service: SuperadminIntegrationEntitlementsPlanAccessService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.integration_entitlements.view',
          'superadmin.integration_entitlements.manage',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/integration-entitlements/plan-access')
export class SuperadminIntegrationEntitlementsPlanAccessCommandController {
  constructor(private readonly service: SuperadminIntegrationEntitlementsPlanAccessService) {}

  @Put()
  upsert(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.upsert(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.integration_entitlements.view',
          'superadmin.integration_entitlements.manage',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
