import { Controller, Get, Headers, Query } from '@nestjs/common';
import {
  SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS,
  SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX,
} from '../overview-constants/superadmin-features-overview-constants.ts';
import { SuperadminFeaturesOverviewPlatformModuleStateQueryService } from '../overview-services/superadmin-features-overview-platform-module-state-query.service.ts';
import type { FeaturesOverviewActorContext } from '../overview-types/superadmin-features-overview-types.ts';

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
