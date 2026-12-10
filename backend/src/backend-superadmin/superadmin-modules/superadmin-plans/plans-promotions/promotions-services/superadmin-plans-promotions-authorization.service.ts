// RESPONSIBILITY: Actor authorization guard helpers for plans-promotions (Rule 83).
// FLOW: SuperadminPlansPromotionsPromotionCreateService | SuperadminPlansPromotionsPromotionListQueryService | SuperadminPlansPromotionsPromotionUpdateService -> SuperadminPlansPromotionsAuthorizationService -> domain rules only

import { Injectable, HttpStatus } from '@nestjs/common';

import { SuperadminPlansPromotionsException } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-exceptions/superadmin-plans-promotions-exceptions.js';
import { SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-constants/superadmin-plans-promotions-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/contracts/core-contracts.stub.js';

/**
 * Enforces authenticated Superadmin actor presence and non-expired session before promotion operations.
 * Intent: Fail closed on unauthenticated or expired actor contexts (Rule 83).
 * Edge Cases: Rejects empty actorId/sessionId or expired `expiresAtMs`.
 * Side Effects: None.
 * AI Notes: Platform role RBAC is verified at host `CorePlatformJwtGuard` + `CorePlatformCommandPolicy`.
 */
@Injectable()
export class SuperadminPlansPromotionsAuthorizationService {
  /**
   * Asserts that the supplied actor context is valid and unexpired.
   * @param context Authenticated actor context.
   */
  assertAuthorized(context: StandalonePlatformActorContext, nowMs: number = Date.now()): void {
    if (!context || !context.actorId || !context.sessionId) {
      throw new SuperadminPlansPromotionsException(
        SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.ERROR_CODES.UNAUTHORIZED,
        'Superadmin actor context is missing.',
        HttpStatus.UNAUTHORIZED,
      );
    }
    if (context.expiresAtMs <= nowMs) {
      throw new SuperadminPlansPromotionsException(
        SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.ERROR_CODES.FORBIDDEN,
        'Superadmin session has expired.',
        HttpStatus.FORBIDDEN,
      );
    }
  }
}
