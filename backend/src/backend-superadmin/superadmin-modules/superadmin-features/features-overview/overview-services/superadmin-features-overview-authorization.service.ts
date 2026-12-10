// RESPONSIBILITY: Application service for features-overview (authorization): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminFeaturesOverviewApiGuardSimulationService | SuperadminFeaturesOverviewPlanEntitlementUpdateService | SuperadminFeaturesOverviewPlatformModuleStateQueryService | SuperadminFeaturesOverviewPlatformToggleService -> SuperadminFeaturesOverviewAuthorizationService -> domain rules only

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminFeaturesOverviewForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';

import type { FeaturesOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

/**
 * superadmin-features-overview-authorization.service implementation.
 */
@Injectable()
export class SuperadminFeaturesOverviewAuthorizationService {
  /**
   * @description Executes assertAuthorized operation.
   * @returns Operation result.
   */
  assertAuthorized(actor: FeaturesOverviewActorContext, requiredPermission: string): void {
    if (!actor || typeof actor.actorId !== 'string' || actor.actorId.trim().length === 0) {
      throw new SuperadminFeaturesOverviewForbiddenException('FEATURES.OVERVIEW.ACTOR_MISSING');
    }
    assertSuperadminActor(actor, undefined, 'FEATURES.OVERVIEW.ROLE_DENIED');
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminFeaturesOverviewForbiddenException(
        `FEATURES.OVERVIEW.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
