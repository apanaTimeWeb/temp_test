import { Module } from '@nestjs/common';
import { WebhooksEndpointsModule } from './webhooks-endpoints/webhooks-endpoints.module.ts';

@Module({
  imports: [WebhooksEndpointsModule],
  exports: [WebhooksEndpointsModule],
})
export class SuperadminWebhooksModule {}
