import { Injectable } from '@nestjs/common';
import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS } from '../active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.ts';
import type { SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto } from '../active-subscribers-dto/superadmin-subscriptions-active-subscribers-active-subscribers-response.dto.ts';
import { SuperadminActiveSubscribersFilterSchema } from '../active-subscribers-dto/superadmin-subscriptions-active-subscribers-filter.dto.ts';
import { SuperadminActiveSubscribersValidationException } from '../active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.ts';
import {
  SuperadminSubscriptionsActiveSubscribersRagMapper,
  type SuperadminSubscriptionsActiveSubscribersRagDocument,
} from '../active-subscribers-mappers/superadmin-subscriptions-active-subscribers-rag.mapper.ts';
import { SuperadminSubscriptionsActiveSubscribersResponseMapper } from '../active-subscribers-mappers/superadmin-subscriptions-active-subscribers-response.mapper.ts';
import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '../active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.ts';
import type { SuperadminActiveSubscribersActorContext } from '../active-subscribers-types/superadmin-subscriptions-active-subscribers-types.ts';
import { SuperadminSubscriptionsActiveSubscribersAuthorizationService } from './superadmin-subscriptions-active-subscribers-authorization.service.ts';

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
