// RESPONSIBILITY: Application service for messaging-wallets-credit-overview (query): orchestrates SuperadminMessagingWalletsCreditOverviewRepository; owns no SQL (Rule 7).
// FLOW: SuperadminMessagingWalletsCreditOverviewController -> SuperadminMessagingWalletsCreditOverviewQueryService -> SuperadminMessagingWalletsCreditOverviewRepository

import { ForbiddenException, Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminMessagingWalletsCreditOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-repositories/superadmin-messaging-wallets-credit-overview.repository.js';

import type { SuperadminMessagingWalletsCreditOverviewProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-dto/superadmin-messaging-wallets-credit-overview-projection-response.dto.js';

/**
 * superadmin-messaging-wallets-credit-overview-query.service implementation.
 */
@Injectable()
export class SuperadminMessagingWalletsCreditOverviewQueryService {
  private readonly repo: SuperadminMessagingWalletsCreditOverviewRepository;

  constructor(@Optional() repository?: SuperadminMessagingWalletsCreditOverviewRepository) {
    this.repo = repository ?? new SuperadminMessagingWalletsCreditOverviewRepository();
  }

  getOverview(actor: {
    actorId: string;
    roleId: string;
    permissions: readonly string[];
  }): SuperadminMessagingWalletsCreditOverviewProjectionResponseDto {
    assertSuperadminActor(actor, 'superadmin.messaging_wallets.view', 'MESSAGING_WALLETS.FORBIDDEN');
    return {
      generatedAt: new Date().toISOString(),
      channels: this.repo.findAll(),
    };
  }
}
