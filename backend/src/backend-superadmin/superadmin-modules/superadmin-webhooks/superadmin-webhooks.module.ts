// RESPONSIBILITY: Superadmin module artifact for superadmin-webhooks.module.ts.
import { Module } from '@nestjs/common';
import { WebhooksEndpointsModule } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/webhooks-endpoints.module.js';

@Module({
  imports: [WebhooksEndpointsModule],
  exports: [WebhooksEndpointsModule],
})
export class SuperadminWebhooksModule {}
