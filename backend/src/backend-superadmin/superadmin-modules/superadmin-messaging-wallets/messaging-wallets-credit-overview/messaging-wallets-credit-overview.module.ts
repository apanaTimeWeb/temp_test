// RESPONSIBILITY: Superadmin module artifact for messaging-wallets-credit-overview.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminMessagingWalletsCreditOverviewController } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-controllers/superadmin-messaging-wallets-credit-overview.controller.js';
import { SuperadminMessagingWalletsCreditOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-repositories/superadmin-messaging-wallets-credit-overview.repository.js';
import { SuperadminMessagingWalletsCreditOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-services/superadmin-messaging-wallets-credit-overview-query.service.js';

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
