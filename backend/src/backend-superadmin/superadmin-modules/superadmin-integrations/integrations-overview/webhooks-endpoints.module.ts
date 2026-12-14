// RESPONSIBILITY: NestJS module wiring for webhooks-endpoints: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> WebhooksEndpointsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminWebhooksEndpointsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-controllers/superadmin-webhooks-endpoints-query.controller.js';
import { SuperadminWebhooksEndpointsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-controllers/superadmin-webhooks-endpoints-command.controller.js';
import { SuperadminWebhooksEndpointsService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-services/superadmin-webhooks-endpoints.service.js';
import { SuperadminWebhooksEndpointsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-repositories/superadmin-webhooks-endpoints-read.repository.js';

@Module({
  controllers: [SuperadminWebhooksEndpointsQueryController, SuperadminWebhooksEndpointsCommandController],
  providers: [SuperadminWebhooksEndpointsReadRepository, SuperadminWebhooksEndpointsService],
  exports: [SuperadminWebhooksEndpointsService],
})
export class WebhooksEndpointsModule {}
