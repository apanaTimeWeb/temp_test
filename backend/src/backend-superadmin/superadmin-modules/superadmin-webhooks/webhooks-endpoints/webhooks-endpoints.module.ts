import { Module } from '@nestjs/common';
import { SuperadminWebhooksEndpointsController } from './endpoints-controllers/superadmin-webhooks-endpoints.controller.ts';
import { SuperadminWebhooksEndpointsService } from './endpoints-services/superadmin-webhooks-endpoints.service.ts';

@Module({
  controllers: [SuperadminWebhooksEndpointsController],
  providers: [SuperadminWebhooksEndpointsService],
  exports: [SuperadminWebhooksEndpointsService],
})
export class WebhooksEndpointsModule {}
