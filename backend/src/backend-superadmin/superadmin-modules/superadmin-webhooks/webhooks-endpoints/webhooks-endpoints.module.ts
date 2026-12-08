import { Module } from '@nestjs/common';
import { SuperadminWebhooksEndpointsController } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/endpoints-controllers/superadmin-webhooks-endpoints.controller.js';
import { SuperadminWebhooksEndpointsService } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/endpoints-services/superadmin-webhooks-endpoints.service.js';

@Module({
  controllers: [SuperadminWebhooksEndpointsController],
  providers: [SuperadminWebhooksEndpointsService],
  exports: [SuperadminWebhooksEndpointsService],
})
export class WebhooksEndpointsModule {}
