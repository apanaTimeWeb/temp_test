// RESPONSIBILITY: NestJS module wiring for messaging-wallets-credit-overview: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> MessagingWalletsCreditOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';

import {
  SuperadminMessagingTenantWalletsController,
  SuperadminMessagingWalletsCreditOverviewController,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-controllers/superadmin-messaging-wallets-credit-overview.controller.js';
import { SuperadminMessagingWalletsCreditOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-repositories/superadmin-messaging-wallets-credit-overview.repository.js';
import { SuperadminMessagingWalletsCreditOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-services/superadmin-messaging-wallets-credit-overview-query.service.js';

@Module({
  controllers: [
    SuperadminMessagingWalletsCreditOverviewController,
    SuperadminMessagingTenantWalletsController,
  ],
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
