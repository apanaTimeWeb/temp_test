import { Injectable } from '@nestjs/common';
import { SuperadminSubscriptionsOverviewForbiddenException } from '../overview-exceptions/superadmin-subscriptions-overview-exceptions.ts';
import type { SuperadminActorContext } from '../overview-types/superadmin-subscriptions-overview-types.ts';

@Injectable()
export class SuperadminSubscriptionsOverviewAuthorizationService {
  assertAuthorized(actor: SuperadminActorContext, requiredPermission: string): void {
    if (!actor || typeof actor.actorId !== 'string' || actor.actorId.trim().length === 0) {
      throw new SuperadminSubscriptionsOverviewForbiddenException('SUBSCRIPTIONS.OVERVIEW.ACTOR_MISSING');
    }
    if (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') {
      throw new SuperadminSubscriptionsOverviewForbiddenException('SUBSCRIPTIONS.OVERVIEW.ROLE_DENIED');
    }
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminSubscriptionsOverviewForbiddenException(
        `SUBSCRIPTIONS.OVERVIEW.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
