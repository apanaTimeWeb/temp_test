// RESPONSIBILITY: Application service for usage-overview (authorization): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminUsageOverviewLibraryUsageDetailQueryService | SuperadminUsageOverviewSystemUsageSummaryQueryService | SuperadminUsageOverviewUsageListQueryService -> SuperadminUsageOverviewAuthorizationService -> domain rules only

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminUsageOverviewForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';

import type { UsageOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

/**
 * superadmin-usage-overview-authorization.service implementation.
 */
@Injectable()
export class SuperadminUsageOverviewAuthorizationService {
  /**
   * @description Executes assertAuthorized operation.
   * @returns Operation result.
   */
  assertAuthorized(actor: UsageOverviewActorContext, requiredPermission: string): void {
    if (!actor || typeof actor.actorId !== 'string' || actor.actorId.trim().length === 0) {
      throw new SuperadminUsageOverviewForbiddenException('USAGE.OVERVIEW.ACTOR_MISSING');
    }
    assertSuperadminActor(actor, undefined, 'USAGE.OVERVIEW.ROLE_DENIED');
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminUsageOverviewForbiddenException(
        `USAGE.OVERVIEW.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
