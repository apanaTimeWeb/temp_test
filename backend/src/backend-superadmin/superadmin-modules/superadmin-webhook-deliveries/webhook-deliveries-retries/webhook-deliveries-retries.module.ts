// RESPONSIBILITY: Superadmin module artifact for webhook-deliveries-retries.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminWebhookDeliveriesRetriesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-controllers/superadmin-webhook-deliveries-retries-query.controller.js';
import { SuperadminWebhookDeliveriesRetriesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-controllers/superadmin-webhook-deliveries-retries-command.controller.js';
import { SuperadminWebhookDeliveriesRetriesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-repositories/superadmin-webhook-deliveries-retries.repository.js';
import { SuperadminWebhookDeliveriesRetriesService } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-services/superadmin-webhook-deliveries-retries.service.js';

@Module({
  controllers: [SuperadminWebhookDeliveriesRetriesQueryController, SuperadminWebhookDeliveriesRetriesCommandController],
  providers: [SuperadminWebhookDeliveriesRetriesRepository, SuperadminWebhookDeliveriesRetriesService],
  exports: [SuperadminWebhookDeliveriesRetriesRepository, SuperadminWebhookDeliveriesRetriesService],
})
export class WebhookDeliveriesRetriesModule {}
