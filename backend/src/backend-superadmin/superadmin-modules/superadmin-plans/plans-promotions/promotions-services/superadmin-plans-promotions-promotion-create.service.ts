// RESPONSIBILITY: Use-case command service for creating promotion campaigns (Rule 1, Rule 48, Rule 103).
// FLOW: controller/service callers -> SuperadminPlansPromotionsPromotionCreateService -> SuperadminPlansPromotionsAuthorizationService | PromotionCreateExecutor

import { Injectable, HttpStatus } from '@nestjs/common';

import { PromotionCreateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-dto/superadmin-plans-promotions-promotion-create-request.dto.js';
import { SuperadminPlansPromotionsAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-authorization.service.js';
import { SuperadminPlansPromotionsException } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-exceptions/superadmin-plans-promotions-exceptions.js';
import { SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-constants/superadmin-plans-promotions-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/contracts/core-contracts.stub.js';

export interface PromotionCreateExecutor {
  create(context: StandalonePlatformActorContext, idempotencyKey: string, input: unknown): Promise<unknown>;
}

/**
 * Use-case command service for `POST /api/v1/superadmin/plans/promotions`.
 * Intent: Authorize actor, validate strict DTO schema, and delegate idempotent promotion creation.
 * Edge Cases: Rejects malformed DTO payloads or invalid promo codes before opening DB transaction.
 * Side Effects: Persists promotion row, outbox event `PLANS.PROMOTION.CREATED`, and audit evidence.
 * AI Notes: Never mutates TypeORM entities directly in service (Rule 99).
 */
@Injectable()
export class SuperadminPlansPromotionsPromotionCreateService {
  constructor(
    private readonly auth: SuperadminPlansPromotionsAuthorizationService,
    private readonly commands: PromotionCreateExecutor,
  ) {}

  /**
   * Validates and executes idempotent creation of a new SaaS promotion campaign.
   */
  async execute(
    context: StandalonePlatformActorContext,
    idempotencyKey: string,
    payload: unknown,
  ): Promise<unknown> {
    this.auth.assertAuthorized(context);
    const parsed = PromotionCreateRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminPlansPromotionsException(
        SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Promotion creation payload failed DTO validation.',
        HttpStatus.BAD_REQUEST,
        'errors.validationFailed',
      );
    }
    return this.commands.create(context, idempotencyKey, parsed.data);
  }
}
