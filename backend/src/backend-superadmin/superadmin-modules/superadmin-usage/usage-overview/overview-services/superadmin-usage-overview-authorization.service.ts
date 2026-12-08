// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { SuperadminUsageOverviewForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';
import type { UsageOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

/**
 * superadmin-usage-overview-authorization.service implementation.
 */
@Injectable()
export class SuperadminUsageOverviewAuthorizationService {
  assertAuthorized(actor: UsageOverviewActorContext, requiredPermission: string): void {
    if (!actor || typeof actor.actorId !== 'string' || actor.actorId.trim().length === 0) {
      throw new SuperadminUsageOverviewForbiddenException('USAGE.OVERVIEW.ACTOR_MISSING');
    }
    if (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') {
      throw new SuperadminUsageOverviewForbiddenException('USAGE.OVERVIEW.ROLE_DENIED');
    }
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminUsageOverviewForbiddenException(
        `USAGE.OVERVIEW.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
