// RESPONSIBILITY: Use-case command service for replacing/updating pricing catalog plans (Rule 1, Rule 41, Rule 103).
// FLOW: controller/service callers -> SuperadminPlansPricingCatalogPlanUpdateService -> SuperadminPlansPricingCatalogAuthorizationService | PlanUpdateExecutor

import { Inject, Injectable, HttpStatus, Optional } from '@nestjs/common';

import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

import { PlanUpdateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-dto/superadmin-plans-pricing-catalog-plan-update-request.dto.js';
import { SuperadminPlansPricingCatalogAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-authorization.service.js';
import { SuperadminPlansPricingCatalogException } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-exceptions/superadmin-plans-pricing-catalog-exceptions.js';
import { SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-constants/superadmin-plans-pricing-catalog-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/contracts/core-contracts.stub.js';

export interface PlanUpdateExecutor {
  replace(
    context: StandalonePlatformActorContext,
    planId: string,
    ifMatch: unknown,
    idempotencyKey: string,
    input: unknown,
  ): Promise<unknown>;
}

/**
 * Use-case command service for `PUT /api/v1/superadmin/plans/catalog/:id`.
 * Intent: Authorize actor, validate strict DTO schema, and enforce optimistic revision check (`If-Match`).
 * Edge Cases: Fails closed on invalid payload or missing `If-Match` header.
 * Side Effects: Updates plan row, increments revision, and emits `PLANS.PRICING_PLAN.UPDATED` outbox event.
 * AI Notes: Never mutates TypeORM entities directly in service (Rule 99).
 */
@Injectable()
export class SuperadminPlansPricingCatalogPlanUpdateService {
  constructor(
    private readonly auth: SuperadminPlansPricingCatalogAuthorizationService,
    private readonly commands: PlanUpdateExecutor,
    @Optional() @Inject(CoreFeatureEntitlementService) private readonly entitlements?: CoreFeatureEntitlementService,
  ) {}

  /**
   * Validates and executes idempotent optimistic-locked replacement of a pricing plan.
   */
  async execute(
    context: StandalonePlatformActorContext,
    planId: string,
    ifMatch: unknown,
    idempotencyKey: string,
    payload: unknown,
  ): Promise<unknown> {
    this.auth.assertAuthorized(context);
    const parsed = PlanUpdateRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminPlansPricingCatalogException(
        SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Plan update payload failed DTO validation.',
        HttpStatus.BAD_REQUEST,
        'errors.validationFailed',
      );
    }
    const result = await this.commands.replace(context, planId, ifMatch, idempotencyKey, parsed.data);
    if (this.entitlements) {
      await this.entitlements.invalidateAll();
    }
    return result;
  }
}
