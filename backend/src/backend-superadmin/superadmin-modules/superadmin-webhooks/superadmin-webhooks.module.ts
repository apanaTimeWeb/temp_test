// RESPONSIBILITY: NestJS module wiring for superadmin-webhooks.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminWebhooksModule -> controllers/providers

import { Module } from '@nestjs/common';

import { WebhooksEndpointsModule } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/webhooks-endpoints.module.js';

@Module({
  imports: [WebhooksEndpointsModule],
  exports: [WebhooksEndpointsModule],
})
export class SuperadminWebhooksModule {}
