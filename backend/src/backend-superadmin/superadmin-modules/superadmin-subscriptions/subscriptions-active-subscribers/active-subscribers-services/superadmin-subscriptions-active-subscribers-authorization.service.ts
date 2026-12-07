import { Injectable } from '@nestjs/common';
import { SuperadminActiveSubscribersForbiddenException } from '../active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.ts';
import type { SuperadminActiveSubscribersActorContext } from '../active-subscribers-types/superadmin-subscriptions-active-subscribers-types.ts';

@Injectable()
export class SuperadminSubscriptionsActiveSubscribersAuthorizationService {
  assertAuthorized(
    actor: SuperadminActiveSubscribersActorContext,
    requiredPermission: string,
  ): void {
    if (!actor || typeof actor.actorId !== 'string' || actor.actorId.trim().length === 0) {
      throw new SuperadminActiveSubscribersForbiddenException(
        'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.ACTOR_MISSING',
      );
    }
    if (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') {
      throw new SuperadminActiveSubscribersForbiddenException(
        'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.ROLE_DENIED',
      );
    }
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminActiveSubscribersForbiddenException(
        `SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
