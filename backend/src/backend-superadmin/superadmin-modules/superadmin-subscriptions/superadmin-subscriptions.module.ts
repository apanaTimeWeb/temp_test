// RESPONSIBILITY: Superadmin module artifact for superadmin-subscriptions.module.ts.
import { Module } from '@nestjs/common';
import { SubscriptionsActiveSubscribersModule } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/subscriptions-active-subscribers.module.js';
import { SubscriptionsOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/subscriptions-overview.module.js';

@Module({
  imports: [SubscriptionsOverviewModule, SubscriptionsActiveSubscribersModule],
  exports: [SubscriptionsOverviewModule, SubscriptionsActiveSubscribersModule],
})
export class SuperadminSubscriptionsModule {}
