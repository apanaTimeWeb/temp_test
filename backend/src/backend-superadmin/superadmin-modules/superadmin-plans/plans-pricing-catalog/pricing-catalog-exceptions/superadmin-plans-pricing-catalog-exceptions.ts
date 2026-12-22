// RESPONSIBILITY: Typed domain exceptions for plans-pricing-catalog (Rule 6 & Rule 64).
// FLOW: SuperadminPlansPricingCatalogAuthorizationService | SuperadminPlansPricingCatalogPlanCreateService | SuperadminPlansPricingCatalogPlanUpdateService -> SuperadminPlansPricingCatalogException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-constants/superadmin-plans-pricing-catalog-constants.js';

/**
 * Base typed exception carrying a stable `DOMAIN.ENTITY.REASON` errorCode.
 * Intent: Prevent raw `Error` leaks and ensure consistent canonical failure envelopes.
 * Edge Cases: Always pairs machine-readable `errorCode` with `HttpStatus` enum (Rule 9).
 * Side Effects: None.
 * AI Notes: Caught by `CoreApiExceptionFilter` in NestJS controller boundary.
 */
export class SuperadminPlansPricingCatalogException extends HttpException {
  readonly errorCode: string;
  readonly messageKey: string | undefined;

  constructor(errorCode: string, message: string, status: HttpStatus, messageKey?: string) {
    super({ errorCode, message, statusCode: status, ...(messageKey ? { messageKey } : {}) }, status);
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

/**
 * Thrown when a requested pricing plan ID does not exist or is soft-deleted.
 */
export class PricingPlanNotFoundException extends SuperadminPlansPricingCatalogException {
  constructor(planId: string) {
    super(
      SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.ERROR_CODES.NOT_FOUND,
      `Pricing plan ${planId} was not found.`,
      HttpStatus.NOT_FOUND,
      'errors.notFound',
    );
  }
}

/**
 * Thrown when optimistic concurrency (`If-Match` revision) fails on plan update.
 */
export class PricingPlanVersionConflictException extends SuperadminPlansPricingCatalogException {
  constructor(planId: string) {
    super(
      SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.ERROR_CODES.CONFLICT,
      `Pricing plan ${planId} was modified concurrently; refresh revision and retry.`,
      HttpStatus.CONFLICT,
      'errors.conflict',
    );
  }
}
