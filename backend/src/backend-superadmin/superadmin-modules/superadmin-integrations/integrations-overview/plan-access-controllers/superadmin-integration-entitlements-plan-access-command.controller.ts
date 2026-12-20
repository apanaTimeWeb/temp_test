// RESPONSIBILITY: HTTP boundary of integration-entitlements-plan-access: serves PUT /superadmin/integration-entitlements/plan-access, PATCH /superadmin/integration-entitlements/plan-access; verifies the actor via guards and delegates to SuperadminIntegrationEntitlementsPlanAccessService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminIntegrationEntitlementsPlanAccessCommandController -> SuperadminIntegrationEntitlementsPlanAccessService -> response envelope

import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, HttpStatus, Patch, Put, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminIntegrationEntitlementsPlanAccessService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-services/superadmin-integration-entitlements-plan-access.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - integration-entitlements-plan-access')
@Controller(['superadmin/integration-entitlements/plan-access', 'api/v1/superadmin/integration-entitlements/plan-access', 'superadmin/integrations/entitlements', 'api/v1/superadmin/integrations/entitlements'])
export class SuperadminIntegrationEntitlementsPlanAccessCommandController {
  constructor(private readonly service: SuperadminIntegrationEntitlementsPlanAccessService) {}

  @ApiOperation({ summary: 'PUT integration-entitlements-plan-access (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Plan entitlement upserted successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid entitlement payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Put()
  upsert(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.upsert(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'PATCH integration-entitlements-plan-access (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Plan entitlement updated successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid entitlement payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Patch()
  patch(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.upsert(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
