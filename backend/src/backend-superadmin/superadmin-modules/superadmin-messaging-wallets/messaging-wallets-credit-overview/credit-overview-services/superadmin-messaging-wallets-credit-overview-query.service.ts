import { ForbiddenException, Injectable, Optional } from '@nestjs/common';
import type { SuperadminMessagingWalletsCreditOverviewProjectionResponseDto } from '../credit-overview-dto/superadmin-messaging-wallets-credit-overview-projection-response.dto.ts';
import { SuperadminMessagingWalletsCreditOverviewRepository } from '../credit-overview-repositories/superadmin-messaging-wallets-credit-overview.repository.ts';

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
    if (
      !actor?.actorId ||
      (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') ||
      !actor.permissions.includes('superadmin.messaging_wallets.view')
    ) {
      throw new ForbiddenException('MESSAGING_WALLETS.FORBIDDEN');
    }
    return {
      generatedAt: new Date().toISOString(),
      channels: this.repo.findAll(),
    };
  }
}
