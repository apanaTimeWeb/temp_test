// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { SuperadminFeaturesOverviewForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
import type { FeaturesOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

/**
 * superadmin-features-overview-authorization.service implementation.
 */
@Injectable()
export class SuperadminFeaturesOverviewAuthorizationService {
  assertAuthorized(actor: FeaturesOverviewActorContext, requiredPermission: string): void {
    if (!actor || typeof actor.actorId !== 'string' || actor.actorId.trim().length === 0) {
      throw new SuperadminFeaturesOverviewForbiddenException('FEATURES.OVERVIEW.ACTOR_MISSING');
    }
    if (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') {
      throw new SuperadminFeaturesOverviewForbiddenException('FEATURES.OVERVIEW.ROLE_DENIED');
    }
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminFeaturesOverviewForbiddenException(
        `FEATURES.OVERVIEW.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
