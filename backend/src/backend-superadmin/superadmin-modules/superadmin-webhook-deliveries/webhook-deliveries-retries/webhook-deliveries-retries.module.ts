import { Module } from '@nestjs/common';
import { SuperadminWebhookDeliveriesRetriesController } from './retries-controllers/superadmin-webhook-deliveries-retries.controller.ts';
import { SuperadminWebhookDeliveriesRetriesRepository } from './retries-repositories/superadmin-webhook-deliveries-retries.repository.ts';
import { SuperadminWebhookDeliveriesRetriesService } from './retries-services/superadmin-webhook-deliveries-retries.service.ts';

@Module({
  controllers: [SuperadminWebhookDeliveriesRetriesController],
  providers: [SuperadminWebhookDeliveriesRetriesRepository, SuperadminWebhookDeliveriesRetriesService],
  exports: [SuperadminWebhookDeliveriesRetriesRepository, SuperadminWebhookDeliveriesRetriesService],
})
export class WebhookDeliveriesRetriesModule {}
