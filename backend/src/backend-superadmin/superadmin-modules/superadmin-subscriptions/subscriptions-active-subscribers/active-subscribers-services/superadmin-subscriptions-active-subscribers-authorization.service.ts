// RESPONSIBILITY: Superadmin application service for superadmin-subscriptions-active-subscribers-authorization.service.
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { SuperadminActiveSubscribersForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.js';
import type { SuperadminActiveSubscribersActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

/**
 * superadmin-subscriptions-active-subscribers-authorization.service implementation.
 */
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
    assertSuperadminActor(actor, undefined, 
        'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.ROLE_DENIED',
      );
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminActiveSubscribersForbiddenException(
        `SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
