// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Delete, Get, Headers, Param, Post, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import {
  SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS,
  SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-constants/superadmin-features-tenant-overrides-constants.js';
import { SuperadminFeaturesTenantOverridesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-services/superadmin-features-tenant-overrides-query.service.js';
import type { TenantOverridesActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-types/superadmin-features-tenant-overrides-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller(SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX)
export class SuperadminFeaturesTenantOverridesCommandController {
  constructor(private readonly service: SuperadminFeaturesTenantOverridesQueryService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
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
