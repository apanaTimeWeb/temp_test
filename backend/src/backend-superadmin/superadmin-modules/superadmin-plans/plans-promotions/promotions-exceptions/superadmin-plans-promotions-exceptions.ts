// RESPONSIBILITY: Typed domain exceptions for plans-promotions (Rule 6 & Rule 64).
// FLOW: SuperadminPlansPromotionsAuthorizationService | SuperadminPlansPromotionsPromotionCreateService | SuperadminPlansPromotionsPromotionUpdateService -> SuperadminPlansPromotionsException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-constants/superadmin-plans-promotions-constants.js';

/**
 * Base typed exception carrying a stable `DOMAIN.ENTITY.REASON` errorCode.
 * Intent: Prevent raw `Error` leaks and ensure consistent canonical failure envelopes.
 * Edge Cases: Always pairs machine-readable `errorCode` with `HttpStatus` enum (Rule 9).
 * Side Effects: None.
 * AI Notes: Caught by `CoreApiExceptionFilter` in NestJS controller boundary.
 */
export class SuperadminPlansPromotionsException extends HttpException {
  readonly errorCode: string;

  constructor(errorCode: string, message: string, status: HttpStatus) {
    super({ errorCode, message, statusCode: status }, status);
    this.errorCode = errorCode;
  }
}

/**
 * Thrown when a requested promotion ID does not exist or is soft-deleted.
 */
export class PromotionNotFoundException extends SuperadminPlansPromotionsException {
  constructor(promotionId: string) {
    super(
      SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.ERROR_CODES.NOT_FOUND,
      `Promotion ${promotionId} was not found.`,
      HttpStatus.NOT_FOUND,
    );
  }
}

/**
 * Thrown when optimistic concurrency (`If-Match` revision) fails on promotion update.
 */
export class PromotionVersionConflictException extends SuperadminPlansPromotionsException {
  constructor(promotionId: string) {
    super(
      SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.ERROR_CODES.CONFLICT,
      `Promotion ${promotionId} was modified concurrently; refresh revision and retry.`,
      HttpStatus.CONFLICT,
    );
  }
}
