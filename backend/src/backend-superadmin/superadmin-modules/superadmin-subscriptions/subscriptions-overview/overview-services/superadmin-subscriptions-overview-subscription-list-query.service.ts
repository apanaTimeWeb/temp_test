// RESPONSIBILITY: Application service for subscriptions-overview (subscription list query): orchestrates SuperadminSubscriptionsOverviewAuthorizationService, SuperadminSubscriptionsOverviewSearchRepository, SuperadminSubscriptionsOverviewResponseMapper, SuperadminSubscriptionsOverviewRagMapper; owns no SQL (Rule 7).
// FLOW: SuperadminSubscriptionsOverviewOrchestratorService | SuperadminSubscriptionsOverviewQueryController -> SuperadminSubscriptionsOverviewSubscriptionListQueryService -> SuperadminSubscriptionsOverviewAuthorizationService | SuperadminSubscriptionsOverviewSearchRepository | SuperadminSubscriptionsOverviewResponseMapper | SuperadminSubscriptionsOverviewRagMapper

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import {
  SuperadminSubscriptionsOverviewFilterSchema,
  type SuperadminSubscriptionsOverviewFilterInput,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-filter.dto.js';
import {
  SuperadminSubscriptionsOverviewNotFoundException,
  SuperadminSubscriptionsOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import {
  SuperadminSubscriptionsOverviewRagMapper,
  type SuperadminSubscriptionsOverviewRagDocument,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-rag.mapper.js';
import { SuperadminSubscriptionsOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-response.mapper.js';
import { SuperadminSubscriptionsOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';

import type { SuperadminSubscriptionsOverviewSubscriptionListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-list-response.dto.js';
import type {
  SuperadminActorContext,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

/**
 * superadmin-subscriptions-overview-subscription-list-query.service implementation.
 */
@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionListQueryService {
  constructor(
    private readonly auth: SuperadminSubscriptionsOverviewAuthorizationService,
    private readonly repository: SuperadminSubscriptionsOverviewSearchRepository,
    private readonly responseMapper: SuperadminSubscriptionsOverviewResponseMapper,
    private readonly ragMapper: SuperadminSubscriptionsOverviewRagMapper,
  ) {}

  async execute(
    actor: SuperadminActorContext,
    rawFilter: unknown,
  ): Promise<
    | SuperadminSubscriptionsOverviewSubscriptionListResponseDto
    | SuperadminSubscriptionsOverviewRagDocument
  > {
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.VIEW);
    const parsed = SuperadminSubscriptionsOverviewFilterSchema.safeParse(rawFilter ?? {});
    if (!parsed.success) {
      throw new SuperadminSubscriptionsOverviewValidationException(parsed.error.message);
    }
    const filter: SuperadminSubscriptionsOverviewFilterInput = parsed.data;
    const pageResult = await this.repository.list({
      search: filter.search,
      status: filter.status,
      cycle: filter.cycle,
      plan: filter.plan,
      page: filter.page,
      limit: filter.limit,
    });

    const response = this.responseMapper.toListResponse({
      items: pageResult.items,
      total: pageResult.total,
      page: pageResult.page,
      limit: pageResult.limit,
      allItemsForSummary: await this.repository.allAsync(),
    });

    if (filter.format === 'rag') {
      return this.ragMapper.toRagDocument(response);
    }
    return response;
  }

  async findDetail(
    actor: SuperadminActorContext,
    subscriptionId: string,
  ): Promise<SuperadminSubscriptionViewRecord> {
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.DETAIL);
    if (!subscriptionId || subscriptionId.trim().length === 0) {
      throw new SuperadminSubscriptionsOverviewValidationException(
        'SUBSCRIPTIONS.OVERVIEW.ID_REQUIRED',
      );
    }
    const found = await this.repository.findById(subscriptionId.trim());
    if (!found) {
      throw new SuperadminSubscriptionsOverviewNotFoundException(subscriptionId);
    }
    return found;
  }

  /** Returns active SaaS plans owned by subscriptions-overview for plan dropdown hydration. */
  async listPlans(actor: SuperadminActorContext): Promise<{
    success: true;
    data: readonly Record<string, unknown>[];
    message: string;
  }> {
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.VIEW);
    const data = await this.repository.listPlansCatalogAsync();
    return { success: true, data, message: 'OK' };
  }
}
