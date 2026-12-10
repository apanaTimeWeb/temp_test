// RESPONSIBILITY: Domain aggregator module for superadmin-messaging-wallets.
// FLOW: superadmin domain aggregator module -> SuperadminMessagingWalletsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { MessagingWalletsCreditOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/messaging-wallets-credit-overview.module.js';

@Module({
  imports: [MessagingWalletsCreditOverviewModule],
  exports: [MessagingWalletsCreditOverviewModule],
})
export class SuperadminMessagingWalletsModule {}
