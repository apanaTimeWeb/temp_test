import { Body, Controller, Headers, Post, Put } from '@nestjs/common';
import {
  SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS,
  SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SuperadminFeaturesOverviewApiGuardSimulationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-api-guard-simulation.service.js';
import { SuperadminFeaturesOverviewPlanEntitlementUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-plan-entitlement-update.service.js';
import { SuperadminFeaturesOverviewPlatformToggleService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-platform-toggle.service.js';
import type { FeaturesOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

@Controller(SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX)
export class SuperadminFeaturesOverviewCommandController {
  constructor(
    private readonly toggleService: SuperadminFeaturesOverviewPlatformToggleService,
    private readonly planEntitlementService: SuperadminFeaturesOverviewPlanEntitlementUpdateService,
    private readonly simulationService: SuperadminFeaturesOverviewApiGuardSimulationService,
  ) {}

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
