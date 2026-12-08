// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, Headers, Put, Query, UseGuards } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIntegrationEntitlementsPlanAccessService } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-services/superadmin-integration-entitlements-plan-access.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller('superadmin/integration-entitlements/plan-access')
export class SuperadminIntegrationEntitlementsPlanAccessQueryController {
  constructor(private readonly service: SuperadminIntegrationEntitlementsPlanAccessService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>,
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.service.list(this.extractActor(headers))).then((res) => ({ format: 'rag', data: res }));
    }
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
