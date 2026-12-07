// RESPONSIBILITY: Use-case command service for creating pricing catalog plans (Rule 1, Rule 48, Rule 103).
// FLOW: CommandController -> superadmin-plans-pricing-catalog-plan-create.service.ts -> ActivationService.

import { Injectable, HttpStatus } from '@nestjs/common';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import { PlanCreateRequestSchema } from '../pricing-catalog-dto/superadmin-plans-pricing-catalog-plan-create-request.dto.ts';
import { SuperadminPlansPricingCatalogAuthorizationService } from './superadmin-plans-pricing-catalog-authorization.service.ts';
import { SuperadminPlansPricingCatalogException } from '../pricing-catalog-exceptions/superadmin-plans-pricing-catalog-exceptions.ts';
import { SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS } from '../pricing-catalog-constants/superadmin-plans-pricing-catalog-constants.ts';

export interface PlanCreateExecutor {
  create(context: StandalonePlatformActorContext, idempotencyKey: string, input: unknown): Promise<unknown>;
}

/**
 * Use-case command service for `POST /api/v1/superadmin/plans/catalog`.
 * Intent: Authorize actor, validate strict DTO schema, and delegate idempotent plan creation.
 * Edge Cases: Rejects malformed DTO payloads before opening DB transaction (Rule 36).
 * Side Effects: Persists plan row, outbox event `PLANS.PLAN.CREATED`, and audit evidence via ActivationService.
 * AI Notes: Never mutates TypeORM entities directly in service (Rule 99).
 */
@Injectable()
export class SuperadminPlansPricingCatalogPlanCreateService {
  constructor(
    private readonly auth: SuperadminPlansPricingCatalogAuthorizationService,
    private readonly commands: PlanCreateExecutor,
  ) {}

  /**
   * Validates and executes idempotent creation of a new SaaS pricing plan.
   */
  async execute(
    context: StandalonePlatformActorContext,
    idempotencyKey: string,
    payload: unknown,
  ): Promise<unknown> {
    this.auth.assertAuthorized(context);
    const parsed = PlanCreateRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminPlansPricingCatalogException(
        SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Plan creation payload failed DTO validation.',
        HttpStatus.BAD_REQUEST,
      );
    }
    return this.commands.create(context, idempotencyKey, parsed.data);
  }
}
