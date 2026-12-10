// RESPONSIBILITY: NestJS module wiring for superadmin-subscriptions.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminSubscriptionsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SubscriptionsActiveSubscribersModule } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/subscriptions-active-subscribers.module.js';
import { SubscriptionsOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/subscriptions-overview.module.js';

@Module({
  imports: [SubscriptionsOverviewModule, SubscriptionsActiveSubscribersModule],
  exports: [SubscriptionsOverviewModule, SubscriptionsActiveSubscribersModule],
})
export class SuperadminSubscriptionsModule {}
