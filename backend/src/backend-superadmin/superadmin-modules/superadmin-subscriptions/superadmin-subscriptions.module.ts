import { Module } from '@nestjs/common';
import { SubscriptionsActiveSubscribersModule } from './subscriptions-active-subscribers/subscriptions-active-subscribers.module.ts';
import { SubscriptionsOverviewModule } from './subscriptions-overview/subscriptions-overview.module.ts';

@Module({
  imports: [SubscriptionsOverviewModule, SubscriptionsActiveSubscribersModule],
  exports: [SubscriptionsOverviewModule, SubscriptionsActiveSubscribersModule],
})
export class SuperadminSubscriptionsModule {}
