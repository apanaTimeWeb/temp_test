import { Injectable } from '@nestjs/common';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '../overview-constants/superadmin-subscriptions-overview-constants.ts';
import type { SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto } from '../overview-dto/superadmin-subscriptions-overview-subscription-summary-response.dto.ts';
import { SuperadminSubscriptionsOverviewResponseMapper } from '../overview-mappers/superadmin-subscriptions-overview-response.mapper.ts';
import { SuperadminSubscriptionsOverviewSearchRepository } from '../overview-repositories/superadmin-subscriptions-overview-search.repository.ts';
import type { SuperadminActorContext } from '../overview-types/superadmin-subscriptions-overview-types.ts';
import { SuperadminSubscriptionsOverviewAuthorizationService } from './superadmin-subscriptions-overview-authorization.service.ts';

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
    return this.responseMapper.toSummaryResponse(this.repository.all());
  }
}
