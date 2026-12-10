// RESPONSIBILITY: Application service for subscriptions-overview (authorization): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminSubscriptionsOverviewSubscriptionActionService | SuperadminSubscriptionsOverviewSubscriptionCreateService | SuperadminSubscriptionsOverviewSubscriptionHistoryService | SuperadminSubscriptionsOverviewSubscriptionListQueryService | +2 more -> SuperadminSubscriptionsOverviewAuthorizationService -> domain rules only

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminSubscriptionsOverviewForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';

import type { SuperadminActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

/**
 * superadmin-subscriptions-overview-authorization.service implementation.
 */
@Injectable()
export class SuperadminSubscriptionsOverviewAuthorizationService {
  /**
   * @description Executes assertAuthorized operation.
   * @returns Operation result.
   */
  assertAuthorized(actor: SuperadminActorContext, requiredPermission: string): void {
    if (!actor || typeof actor.actorId !== 'string' || actor.actorId.trim().length === 0) {
      throw new SuperadminSubscriptionsOverviewForbiddenException('SUBSCRIPTIONS.OVERVIEW.ACTOR_MISSING');
    }
    assertSuperadminActor(actor, undefined, 'SUBSCRIPTIONS.OVERVIEW.ROLE_DENIED');
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminSubscriptionsOverviewForbiddenException(
        `SUBSCRIPTIONS.OVERVIEW.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
