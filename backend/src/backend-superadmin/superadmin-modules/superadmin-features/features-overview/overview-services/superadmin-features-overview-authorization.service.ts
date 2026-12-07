import { Injectable } from '@nestjs/common';
import { SuperadminFeaturesOverviewForbiddenException } from '../overview-exceptions/superadmin-features-overview-exceptions.ts';
import type { FeaturesOverviewActorContext } from '../overview-types/superadmin-features-overview-types.ts';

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
