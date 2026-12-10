// RESPONSIBILITY: Actor authorization guard helpers for plans-pricing-catalog (Rule 83).
// FLOW: SuperadminPlansPricingCatalogPlanCreateService | SuperadminPlansPricingCatalogPlanListQueryService | SuperadminPlansPricingCatalogPlanUpdateService -> SuperadminPlansPricingCatalogAuthorizationService -> domain rules only

import { Injectable, HttpStatus } from '@nestjs/common';

import { SuperadminPlansPricingCatalogException } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-exceptions/superadmin-plans-pricing-catalog-exceptions.js';
import { SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-constants/superadmin-plans-pricing-catalog-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/contracts/core-contracts.stub.js';

/**
 * Enforces authenticated Superadmin actor presence and non-expired session before catalog operations.
 * Intent: Fail closed on unauthenticated or expired actor contexts (Rule 83).
 * Edge Cases: Rejects empty actorId/sessionId or expired `expiresAtMs`.
 * Side Effects: None.
 * AI Notes: Platform role RBAC is verified at host `CorePlatformJwtGuard` + `CorePlatformCommandPolicy`.
 */
@Injectable()
export class SuperadminPlansPricingCatalogAuthorizationService {
  /**
   * Asserts that the supplied actor context is valid and unexpired.
   * @param context Authenticated actor context.
   */
  assertAuthorized(context: StandalonePlatformActorContext, nowMs: number = Date.now()): void {
    if (!context || !context.actorId || !context.sessionId) {
      throw new SuperadminPlansPricingCatalogException(
        SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.ERROR_CODES.UNAUTHORIZED,
        'Superadmin actor context is missing.',
        HttpStatus.UNAUTHORIZED,
      );
    }
    if (context.expiresAtMs <= nowMs) {
      throw new SuperadminPlansPricingCatalogException(
        SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.ERROR_CODES.FORBIDDEN,
        'Superadmin session has expired.',
        HttpStatus.FORBIDDEN,
      );
    }
  }
}
