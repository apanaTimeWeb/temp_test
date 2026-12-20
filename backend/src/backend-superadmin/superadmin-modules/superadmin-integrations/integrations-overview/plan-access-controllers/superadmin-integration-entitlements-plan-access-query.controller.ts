// RESPONSIBILITY: HTTP boundary of integration-entitlements-plan-access: serves GET /superadmin/integration-entitlements/plan-access; verifies the actor via guards and delegates to SuperadminIntegrationEntitlementsPlanAccessService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminIntegrationEntitlementsPlanAccessQueryController -> SuperadminIntegrationEntitlementsPlanAccessService -> response envelope

import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminIntegrationEntitlementsPlanAccessRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-mappers/superadmin-integration-entitlements-plan-access-rag.mapper.js';
import { SuperadminIntegrationEntitlementsPlanAccessService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-services/superadmin-integration-entitlements-plan-access.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - integration-entitlements-plan-access')
@Controller(['superadmin/integration-entitlements/plan-access', 'api/v1/superadmin/integration-entitlements/plan-access', 'superadmin/integrations/entitlements', 'api/v1/superadmin/integrations/entitlements'])
export class SuperadminIntegrationEntitlementsPlanAccessQueryController {
  constructor(private readonly service: SuperadminIntegrationEntitlementsPlanAccessService) {}

  @ApiOperation({ summary: 'GET integration-entitlements-plan-access (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Plan entitlements retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
    @Query('planCode') planCode?: string,
    @Query('providerKey') providerKey?: string,
    @Query('allowed') allowed?: string,
  ) {
    const filter = {
      ...(planCode ? { planCode } : {}),
      ...(providerKey ? { providerKey } : {}),
      ...(allowed !== undefined && allowed !== '' ? { allowed } : {}),
    };
    const res = await this.service.list(this.extractActor(req), filter);
    if (format === 'rag') {
      return SuperadminIntegrationEntitlementsPlanAccessRagMapper.toRagDocument(res.items);
    }
    return res;
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
