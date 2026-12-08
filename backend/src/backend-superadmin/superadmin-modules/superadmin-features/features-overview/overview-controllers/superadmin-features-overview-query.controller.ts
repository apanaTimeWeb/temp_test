import { Controller, Get, Headers, Query } from '@nestjs/common';
import {
  SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS,
  SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SuperadminFeaturesOverviewPlatformModuleStateQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-platform-module-state-query.service.js';
import type { FeaturesOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

@Controller(SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX)
export class SuperadminFeaturesOverviewQueryController {
  constructor(
    private readonly queryService: SuperadminFeaturesOverviewPlatformModuleStateQueryService,
  ) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query() query: Record<string, unknown>,
  ) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS.VIEW];
    const actor: FeaturesOverviewActorContext = {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      sessionId: headers['x-session-id'] ?? 'session-default',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
      requestId: headers['x-request-id'] ?? 'req-default',
    };
    return this.queryService.execute(actor, query);
  }
}
