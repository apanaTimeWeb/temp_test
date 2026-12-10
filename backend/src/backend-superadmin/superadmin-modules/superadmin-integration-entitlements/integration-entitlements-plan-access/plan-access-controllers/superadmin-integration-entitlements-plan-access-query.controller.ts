// RESPONSIBILITY: HTTP boundary of integration-entitlements-plan-access: serves GET /superadmin/integration-entitlements/plan-access; verifies the actor via guards and delegates to SuperadminIntegrationEntitlementsPlanAccessService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminIntegrationEntitlementsPlanAccessQueryController -> SuperadminIntegrationEntitlementsPlanAccessService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Put, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminIntegrationEntitlementsPlanAccessService } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-services/superadmin-integration-entitlements-plan-access.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - integration-entitlements-plan-access')
@Controller(['superadmin/integration-entitlements/plan-access', 'api/v1/superadmin/integration-entitlements/plan-access', 'superadmin/integrations/entitlements', 'api/v1/superadmin/integrations/entitlements'])
export class SuperadminIntegrationEntitlementsPlanAccessQueryController {
  constructor(private readonly service: SuperadminIntegrationEntitlementsPlanAccessService) {}

  @ApiOperation({ summary: 'GET integration-entitlements-plan-access (root)' })
  @Get()
  list(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.service.list(this.extractActor(req))).then((res) => ({ format: 'rag', data: res }));
    }
    return this.service.list(this.extractActor(req));
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
