// RESPONSIBILITY: Application service for messaging-wallets-credit-overview (query): orchestrates SuperadminMessagingWalletsCreditOverviewRepository; owns no SQL (Rule 7).
// FLOW: SuperadminMessagingWalletsCreditOverviewController -> SuperadminMessagingWalletsCreditOverviewQueryService -> SuperadminMessagingWalletsCreditOverviewRepository

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import type { SuperadminMessagingWalletsCreditOverviewProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-dto/superadmin-messaging-wallets-credit-overview-projection-response.dto.js';
import { SuperadminMessagingWalletsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-exceptions/superadmin-messaging-wallets-credit-overview-exceptions.js';
import { SuperadminMessagingWalletsCreditOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-repositories/superadmin-messaging-wallets-credit-overview.repository.js';

/**
 * superadmin-messaging-wallets-credit-overview-query.service implementation.
 */
@Injectable()
export class SuperadminMessagingWalletsCreditOverviewQueryService {
  constructor(private readonly repo: SuperadminMessagingWalletsCreditOverviewRepository) {}

  private assertRepository(): SuperadminMessagingWalletsCreditOverviewRepository {
    if (!this.repo) {
      throw new SuperadminMessagingWalletsInternalException(
        'MESSAGING_WALLETS.REPOSITORY_UNAVAILABLE',
        'Messaging wallets repository is not registered.',
      );
    }
    return this.repo;
  }

  async getOverview(actor: {
    actorId: string;
    roleId: string;
    permissions: readonly string[];
  }): Promise<SuperadminMessagingWalletsCreditOverviewProjectionResponseDto> {
    assertSuperadminActor(actor, 'superadmin.messaging_wallets.view', 'MESSAGING_WALLETS.FORBIDDEN');
    const channels = await this.assertRepository().findAllAsync();
    return {
      generatedAt: new Date().toISOString(),
      channels,
    };
  }
}
