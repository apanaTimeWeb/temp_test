// RESPONSIBILITY: NestJS module wiring for superadmin-webhook-deliveries.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminWebhookDeliveriesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { WebhookDeliveriesRetriesModule } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/webhook-deliveries-retries.module.js';

@Module({
  imports: [WebhookDeliveriesRetriesModule],
  exports: [WebhookDeliveriesRetriesModule],
})
export class SuperadminWebhookDeliveriesModule {}
