// RESPONSIBILITY: Use-case command service for replacing/updating promotion campaigns (Rule 1, Rule 41, Rule 103).
// FLOW: controller/service callers -> SuperadminPlansPromotionsPromotionUpdateService -> SuperadminPlansPromotionsAuthorizationService | PromotionUpdateExecutor

import { Injectable, HttpStatus } from '@nestjs/common';

import { PromotionUpdateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-dto/superadmin-plans-promotions-promotion-update-request.dto.js';
import { SuperadminPlansPromotionsAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-authorization.service.js';
import { SuperadminPlansPromotionsException } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-exceptions/superadmin-plans-promotions-exceptions.js';
import { SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-constants/superadmin-plans-promotions-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/contracts/core-contracts.stub.js';

export interface PromotionUpdateExecutor {
  replace(
    context: StandalonePlatformActorContext,
    promotionId: string,
    ifMatch: unknown,
    idempotencyKey: string,
    input: unknown,
  ): Promise<unknown>;
}

/**
 * Use-case command service for `PUT /api/v1/superadmin/plans/promotions/:id`.
 * Intent: Authorize actor, validate strict DTO schema, and enforce optimistic revision check (`If-Match`).
 * Edge Cases: Fails closed on invalid payload or missing `If-Match` header.
 * Side Effects: Updates promotion row, increments revision, and emits `PLANS.PROMOTION.UPDATED` outbox event.
 * AI Notes: Never mutates TypeORM entities directly in service (Rule 99).
 */
@Injectable()
export class SuperadminPlansPromotionsPromotionUpdateService {
  constructor(
    private readonly auth: SuperadminPlansPromotionsAuthorizationService,
    private readonly commands: PromotionUpdateExecutor,
  ) {}

  /**
   * Validates and executes idempotent optimistic-locked replacement of a promotion campaign.
   */
  async execute(
    context: StandalonePlatformActorContext,
    promotionId: string,
    ifMatch: unknown,
    idempotencyKey: string,
    payload: unknown,
  ): Promise<unknown> {
    this.auth.assertAuthorized(context);
    const parsed = PromotionUpdateRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminPlansPromotionsException(
        SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Promotion update payload failed DTO validation.',
        HttpStatus.BAD_REQUEST,
        'errors.validationFailed',
      );
    }
    return this.commands.replace(context, promotionId, ifMatch, idempotencyKey, parsed.data);
  }
}
