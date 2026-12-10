// RESPONSIBILITY: Superadmin module artifact for webhooks-endpoints.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminWebhooksEndpointsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/endpoints-controllers/superadmin-webhooks-endpoints-query.controller.js';
import { SuperadminWebhooksEndpointsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/endpoints-controllers/superadmin-webhooks-endpoints-command.controller.js';
import { SuperadminWebhooksEndpointsService } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/endpoints-services/superadmin-webhooks-endpoints.service.js';
import { SuperadminWebhooksEndpointsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/endpoints-repositories/superadmin-webhooks-endpoints-read.repository.js';

@Module({
  controllers: [SuperadminWebhooksEndpointsQueryController, SuperadminWebhooksEndpointsCommandController],
  providers: [SuperadminWebhooksEndpointsReadRepository, SuperadminWebhooksEndpointsService],
  exports: [SuperadminWebhooksEndpointsService],
})
export class WebhooksEndpointsModule {}
