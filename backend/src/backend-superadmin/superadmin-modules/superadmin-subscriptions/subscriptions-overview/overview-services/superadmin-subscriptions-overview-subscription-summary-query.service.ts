// RESPONSIBILITY: Application service for subscriptions-overview (summary query); owns no SQL (Rule 7).
// FLOW: QueryController | Orchestrator -> SummaryQueryService -> OverviewQueryStoragePort -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SuperadminSubscriptionsOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-mappers/superadmin-subscriptions-overview-response.mapper.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';

import type { SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-summary-response.dto.js';
import type {
  OverviewQueryStoragePort,
  SuperadminActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService {
  constructor(
    private readonly auth: SuperadminSubscriptionsOverviewAuthorizationService,
    private readonly repository: OverviewQueryStoragePort,
    private readonly responseMapper: SuperadminSubscriptionsOverviewResponseMapper,
  ) {}

  async execute(
    actor: SuperadminActorContext,
  ): Promise<SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.VIEW);
    return this.responseMapper.toSummaryResponse(await this.repository.allAsync());
  }
}
