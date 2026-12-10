// RESPONSIBILITY: HTTP boundary of features-tenant-overrides: serves GET /superadmin/features/tenant-overrides; verifies the actor via guards and delegates to SuperadminFeaturesTenantOverridesQueryService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminFeaturesTenantOverridesQueryController -> SuperadminFeaturesTenantOverridesQueryService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import {
  SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS,
  SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-constants/superadmin-features-tenant-overrides-constants.js';
import { SuperadminFeaturesTenantOverridesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-services/superadmin-features-tenant-overrides-query.service.js';

import type { TenantOverridesActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-types/superadmin-features-tenant-overrides-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - features-tenant-overrides')
@Controller([SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX, `api/v1/${SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX}`])
export class SuperadminFeaturesTenantOverridesQueryController {
  constructor(private readonly service: SuperadminFeaturesTenantOverridesQueryService) {}

  @ApiOperation({ summary: 'GET features-tenant-overrides (root)' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('tenantId') tenantId?: string,
  
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.service.list(this.extractActor(req), tenantId)).then((res) => ({ format: 'rag', data: res }));
    }
    return this.service.list(this.extractActor(req), tenantId);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
