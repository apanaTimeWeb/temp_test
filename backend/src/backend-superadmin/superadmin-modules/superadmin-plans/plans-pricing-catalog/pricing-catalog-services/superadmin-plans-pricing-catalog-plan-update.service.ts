// RESPONSIBILITY: Use-case command service for replacing/updating pricing catalog plans (Rule 1, Rule 41, Rule 103).
// FLOW: CommandController -> superadmin-plans-pricing-catalog-plan-update.service.ts -> ActivationService.

import { Injectable, HttpStatus } from '@nestjs/common';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import { PlanUpdateRequestSchema } from '../pricing-catalog-dto/superadmin-plans-pricing-catalog-plan-update-request.dto.ts';
import { SuperadminPlansPricingCatalogAuthorizationService } from './superadmin-plans-pricing-catalog-authorization.service.ts';
import { SuperadminPlansPricingCatalogException } from '../pricing-catalog-exceptions/superadmin-plans-pricing-catalog-exceptions.ts';
import { SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS } from '../pricing-catalog-constants/superadmin-plans-pricing-catalog-constants.ts';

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
 * Side Effects: Updates plan row, increments revision, and emits `PLANS.PLAN.UPDATED` outbox event.
 * AI Notes: Never mutates TypeORM entities directly in service (Rule 99).
 */
@Injectable()
export class SuperadminPlansPricingCatalogPlanUpdateService {
  constructor(
    private readonly auth: SuperadminPlansPricingCatalogAuthorizationService,
    private readonly commands: PlanUpdateExecutor,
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
      );
    }
    return this.commands.replace(context, planId, ifMatch, idempotencyKey, parsed.data);
  }
}
