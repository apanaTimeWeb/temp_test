// RESPONSIBILITY: Application service for subscriptions-active-subscribers (active subscribers query): orchestrates SuperadminSubscriptionsActiveSubscribersAuthorizationService, SuperadminSubscriptionsActiveSubscribersReadRepository, SuperadminSubscriptionsActiveSubscribersResponseMapper, SuperadminSubscriptionsActiveSubscribersRagMapper; owns no SQL (Rule 7).
// FLOW: SuperadminSubscriptionsActiveSubscribersQueryCommandController | SuperadminSubscriptionsActiveSubscribersQueryQueryController -> SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService -> SuperadminSubscriptionsActiveSubscribersAuthorizationService | SuperadminSubscriptionsActiveSubscribersReadRepository | SuperadminSubscriptionsActiveSubscribersResponseMapper | SuperadminSubscriptionsActiveSubscribersRagMapper

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';
import { SuperadminActiveSubscribersFilterSchema } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-dto/superadmin-subscriptions-active-subscribers-filter.dto.js';
import { SuperadminActiveSubscribersValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.js';
import {
  SuperadminSubscriptionsActiveSubscribersRagMapper,
  type SuperadminSubscriptionsActiveSubscribersRagDocument,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-mappers/superadmin-subscriptions-active-subscribers-rag.mapper.js';
import { SuperadminSubscriptionsActiveSubscribersResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-mappers/superadmin-subscriptions-active-subscribers-response.mapper.js';
import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.js';
import { SuperadminSubscriptionsActiveSubscribersAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-authorization.service.js';

import type { SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-dto/superadmin-subscriptions-active-subscribers-active-subscribers-response.dto.js';
import type { SuperadminActiveSubscribersActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

/**
 * superadmin-subscriptions-active-subscribers-active-subscribers-query.service implementation.
 */
@Injectable()
export class SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService {
  constructor(
    private readonly auth: SuperadminSubscriptionsActiveSubscribersAuthorizationService,
    private readonly repository: SuperadminSubscriptionsActiveSubscribersReadRepository,
    private readonly responseMapper: SuperadminSubscriptionsActiveSubscribersResponseMapper,
    private readonly ragMapper: SuperadminSubscriptionsActiveSubscribersRagMapper,
  ) {}

  async execute(
    actor: SuperadminActiveSubscribersActorContext,
    rawFilter: unknown,
  ): Promise<
    | SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto
    | SuperadminSubscriptionsActiveSubscribersRagDocument
  > {
    this.auth.assertAuthorized(
      actor,
      SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS.VIEW,
    );

    const parsed = SuperadminActiveSubscribersFilterSchema.safeParse(rawFilter ?? {});
    if (!parsed.success) {
      throw new SuperadminActiveSubscribersValidationException(parsed.error.message);
    }

    const pageResult = await this.repository.list({
      search: parsed.data.search,
      status: parsed.data.status,
      plan: parsed.data.plan,
      cycle: parsed.data.cycle,
      page: parsed.data.page,
      limit: parsed.data.limit,
    });

    const response = this.responseMapper.toResponse({
      items: pageResult.items,
      total: pageResult.total,
      page: pageResult.page,
      limit: pageResult.limit,
      allItemsForSummary: this.repository.all(),
    });

    if (parsed.data.format === 'rag') {
      return this.ragMapper.toRagDocument(response);
    }
    return response;
  }
}
