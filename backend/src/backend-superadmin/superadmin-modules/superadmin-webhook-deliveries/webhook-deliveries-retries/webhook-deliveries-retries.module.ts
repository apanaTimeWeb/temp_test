import { Module } from '@nestjs/common';
import { SuperadminWebhookDeliveriesRetriesController } from './retries-controllers/superadmin-webhook-deliveries-retries.controller.ts';
import { SuperadminWebhookDeliveriesRetriesService } from './retries-services/superadmin-webhook-deliveries-retries.service.ts';

@Module({
  controllers: [SuperadminWebhookDeliveriesRetriesController],
  providers: [SuperadminWebhookDeliveriesRetriesService],
  exports: [SuperadminWebhookDeliveriesRetriesService],
})
export class WebhookDeliveriesRetriesModule {}
