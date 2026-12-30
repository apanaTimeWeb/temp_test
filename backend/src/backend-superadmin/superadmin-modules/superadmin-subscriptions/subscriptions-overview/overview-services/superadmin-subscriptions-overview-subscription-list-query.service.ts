// RESPONSIBILITY: Application service for subscriptions-overview (subscription list query): orchestrates authorization, PostgreSQL reads, and mappers; owns no SQL (Rule 7).
// FLOW: QueryController | Orchestrator -> ListQueryService -> OverviewQueryStoragePort -> PostgreSQL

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
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';
import { formatSafeValidationCode } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.helpers.js';

import type { SuperadminSubscriptionsOverviewSubscriptionListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-list-response.dto.js';
import type {
  OverviewQueryStoragePort,
  SuperadminActorContext,
  SuperadminSubscriptionPromotionQuote,
  SuperadminSubscriptionViewRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionListQueryService {
  constructor(
    private readonly auth: SuperadminSubscriptionsOverviewAuthorizationService,
    private readonly repository: OverviewQueryStoragePort,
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
      throw new SuperadminSubscriptionsOverviewValidationException(
        formatSafeValidationCode('SUBSCRIPTIONS.OVERVIEW.INVALID_FILTER', parsed.error.issues),
      );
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

    const allItemsForSummary =
      pageResult.allSummaryItems ?? (await this.repository.allAsync());

    const response = this.responseMapper.toListResponse({
      items: pageResult.items,
      total: pageResult.total,
      page: pageResult.page,
      limit: pageResult.limit,
      allItemsForSummary,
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

  async listPlans(actor: SuperadminActorContext): Promise<{
    success: true;
    data: readonly Record<string, unknown>[];
    message: string;
  }> {
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.VIEW);
    const data = this.repository.listPlansCatalogAsync
      ? await this.repository.listPlansCatalogAsync()
      : [];
    return {
      success: true,
      data,
      message: 'Plans retrieved successfully',
    };
  }

  async listLibraries(actor: SuperadminActorContext): Promise<{
    success: true;
    data: readonly Record<string, unknown>[];
    message: string;
  }> {
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.VIEW);
    const data = this.repository.listLibrariesCatalogAsync
      ? await this.repository.listLibrariesCatalogAsync()
      : [];
    return {
      success: true,
      data,
      message: 'Libraries retrieved successfully',
    };
  }

  async validatePromotion(
    actor: SuperadminActorContext,
    code: string,
    amount?: number,
    planId?: string,
    expectedCurrency?: string,
  ): Promise<{
    success: true;
    data: SuperadminSubscriptionPromotionQuote;
    message: string;
  }> {
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.VIEW);
    if (!this.repository.validatePromotionAsync) {
      throw new SuperadminSubscriptionsOverviewValidationException('Promotion lookup unavailable');
    }
    const cleanPlanId = planId && planId.trim() ? planId.trim() : undefined;
    const cleanCurrency = expectedCurrency && expectedCurrency.trim() ? expectedCurrency.trim().toUpperCase() : 'INR';
    const data = await this.repository.validatePromotionAsync(code, Number.isFinite(amount) ? Number(amount) : 0, cleanPlanId, cleanCurrency);
    return {
      success: true,
      data,
      message: 'Promotion validated successfully',
    };
  }
}
