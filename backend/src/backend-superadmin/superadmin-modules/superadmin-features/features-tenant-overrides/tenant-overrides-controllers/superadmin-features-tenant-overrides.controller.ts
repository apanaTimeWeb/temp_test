import { Body, Controller, Delete, Get, Headers, Param, Post, Query } from '@nestjs/common';
import {
  SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS,
  SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-constants/superadmin-features-tenant-overrides-constants.js';
import { SuperadminFeaturesTenantOverridesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-services/superadmin-features-tenant-overrides-query.service.js';
import type { TenantOverridesActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-types/superadmin-features-tenant-overrides-types.js';

@Controller(SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX)
export class SuperadminFeaturesTenantOverridesQueryController {
  constructor(private readonly service: SuperadminFeaturesTenantOverridesQueryService) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.service.list(this.extractActor(headers), tenantId);
  }

  private extractActor(headers: Record<string, string | undefined>): TenantOverridesActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : Object.values(SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS);
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller(SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX)
export class SuperadminFeaturesTenantOverridesCommandController {
  constructor(private readonly service: SuperadminFeaturesTenantOverridesQueryService) {}

  @Post()
  save(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.save(this.extractActor(headers), body);
  }

  @Delete(':overrideId')
  remove(
    @Headers() headers: Record<string, string | undefined>,
    @Param('overrideId') overrideId: string,
  ) {
    return this.service.remove(this.extractActor(headers), overrideId);
  }

  private extractActor(headers: Record<string, string | undefined>): TenantOverridesActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : Object.values(SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS);
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
