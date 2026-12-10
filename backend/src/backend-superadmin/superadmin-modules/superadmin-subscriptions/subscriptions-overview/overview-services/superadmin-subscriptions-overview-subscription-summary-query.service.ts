// RESPONSIBILITY: Application service for subscriptions-overview (subscription summary query): orchestrates SuperadminSubscriptionsOverviewAuthorizationService, SuperadminSubscriptionsOverviewSearchRepository, SuperadminSubscriptionsOverviewResponseMapper; owns no SQL (Rule 7).
// FLOW: SuperadminSubscriptionsOverviewOrchestratorService | SuperadminSubscriptionsOverviewQueryController -> SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService -> SuperadminSubscriptionsOverviewAuthorizationService | SuperadminSubscriptionsOverviewSearchRepository | SuperadminSubscriptionsOverviewResponseMapper

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SuperadminSubscriptionsOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-response.mapper.js';
import { SuperadminSubscriptionsOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.repository.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';

import type { SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-summary-response.dto.js';
import type { SuperadminActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

/**
 * superadmin-subscriptions-overview-subscription-summary-query.service implementation.
 */
@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService {
  constructor(
    private readonly auth: SuperadminSubscriptionsOverviewAuthorizationService,
    private readonly repository: SuperadminSubscriptionsOverviewSearchRepository,
    private readonly responseMapper: SuperadminSubscriptionsOverviewResponseMapper,
  ) {}

  async execute(
    actor: SuperadminActorContext,
  ): Promise<SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.VIEW);
    return this.responseMapper.toSummaryResponse(await this.repository.allAsync());
  }
}
