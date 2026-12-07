import { Module } from '@nestjs/common';
import { SuperadminMessagingWalletsCreditOverviewController } from './credit-overview-controllers/superadmin-messaging-wallets-credit-overview.controller.ts';
import { SuperadminMessagingWalletsCreditOverviewRepository } from './credit-overview-repositories/superadmin-messaging-wallets-credit-overview.repository.ts';
import { SuperadminMessagingWalletsCreditOverviewQueryService } from './credit-overview-services/superadmin-messaging-wallets-credit-overview-query.service.ts';

@Module({
  controllers: [SuperadminMessagingWalletsCreditOverviewController],
  providers: [
    SuperadminMessagingWalletsCreditOverviewRepository,
    SuperadminMessagingWalletsCreditOverviewQueryService,
  ],
  exports: [
    SuperadminMessagingWalletsCreditOverviewRepository,
    SuperadminMessagingWalletsCreditOverviewQueryService,
  ],
})
export class MessagingWalletsCreditOverviewModule {}
