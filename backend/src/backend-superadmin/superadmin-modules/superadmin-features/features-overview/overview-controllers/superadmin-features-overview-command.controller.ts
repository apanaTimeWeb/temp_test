// RESPONSIBILITY: HTTP boundary of features-overview: serves POST /superadmin/features/overview/toggle, PUT /superadmin/features/overview/plan-entitlements, POST /superadmin/features/overview/simulate-guard; verifies the actor via guards and delegates to SuperadminFeaturesOverviewPlatformToggleService, SuperadminFeaturesOverviewPlanEntitlementUpdateService, SuperadminFeaturesOverviewApiGuardSimulationService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminFeaturesOverviewCommandController -> SuperadminFeaturesOverviewPlatformToggleService | SuperadminFeaturesOverviewPlanEntitlementUpdateService | SuperadminFeaturesOverviewApiGuardSimulationService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Post, Put, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import {
  SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS,
  SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SuperadminFeaturesOverviewApiGuardSimulationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-api-guard-simulation.service.js';
import { SuperadminFeaturesOverviewPlanEntitlementUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-plan-entitlement-update.service.js';
import { SuperadminFeaturesOverviewPlatformToggleService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-platform-toggle.service.js';

import type { FeaturesOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - features-overview')
@Controller([SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX, `api/v1/${SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX}`])
export class SuperadminFeaturesOverviewCommandController {
  constructor(
    private readonly toggleService: SuperadminFeaturesOverviewPlatformToggleService,
    private readonly planEntitlementService: SuperadminFeaturesOverviewPlanEntitlementUpdateService,
    private readonly simulationService: SuperadminFeaturesOverviewApiGuardSimulationService,
  ) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST features-overview (toggle)' })
  @Post('toggle')
  toggle(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.toggleService.execute(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'PUT features-overview (plan-entitlements)' })
  @Put('plan-entitlements')
  updateEntitlements(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.planEntitlementService.execute(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST features-overview (simulate-guard)' })
  @Post('simulate-guard')
  simulateGuard(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.simulationService.simulate(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
