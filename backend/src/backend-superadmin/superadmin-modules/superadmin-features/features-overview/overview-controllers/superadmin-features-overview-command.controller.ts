// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Headers, Post, Put, UseGuards, UseInterceptors } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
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
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller(SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX)
export class SuperadminFeaturesOverviewCommandController {
  constructor(
    private readonly toggleService: SuperadminFeaturesOverviewPlatformToggleService,
    private readonly planEntitlementService: SuperadminFeaturesOverviewPlanEntitlementUpdateService,
    private readonly simulationService: SuperadminFeaturesOverviewApiGuardSimulationService,
  ) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @Post('toggle')
  toggle(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.toggleService.execute(this.extractActor(headers), body);
  }

  @Put('plan-entitlements')
  updateEntitlements(
    @Headers() headers: Record<string, string | undefined>,
    @Body() body: unknown,
  ) {
    return this.planEntitlementService.execute(this.extractActor(headers), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @Post('simulate-guard')
  simulateGuard(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.simulationService.simulate(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>): FeaturesOverviewActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS.PLATFORM_TOGGLE,
          SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS.PLAN_ENTITLEMENT_UPDATE,
          SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS.API_SIMULATE,
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      sessionId: headers['x-session-id'] ?? 'session-default',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
      requestId: headers['x-request-id'] ?? 'req-default',
    };
  }
}
