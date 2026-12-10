// RESPONSIBILITY: Superadmin module artifact for superadmin-webhook-deliveries.module.ts.
import { Module } from '@nestjs/common';
import { WebhookDeliveriesRetriesModule } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/webhook-deliveries-retries.module.js';

@Module({
  imports: [WebhookDeliveriesRetriesModule],
  exports: [WebhookDeliveriesRetriesModule],
})
export class SuperadminWebhookDeliveriesModule {}
