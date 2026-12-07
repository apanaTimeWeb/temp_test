import { Module } from '@nestjs/common';
import { WebhookDeliveriesRetriesModule } from './webhook-deliveries-retries/webhook-deliveries-retries.module.ts';

@Module({
  imports: [WebhookDeliveriesRetriesModule],
  exports: [WebhookDeliveriesRetriesModule],
})
export class SuperadminWebhookDeliveriesModule {}
