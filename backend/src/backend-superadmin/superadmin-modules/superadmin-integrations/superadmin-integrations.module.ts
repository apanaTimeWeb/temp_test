// RESPONSIBILITY: NestJS module wiring for superadmin-integrations.module.ts: aggregates all integration sub-modules.
// FLOW: BackendSuperadminModule -> SuperadminIntegrationsModule -> child sub-modules

import { Module } from '@nestjs/common';

import { ApiAccessKeysModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/api-access-keys.module.js';
import { ApiRateLimitsPolicyModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/api-rate-limits-policy.module.js';
import { IntegrationEntitlementsPlanAccessModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/integration-entitlements-plan-access.module.js';
import { IntegrationsLogsModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/integrations-logs.module.js';
import { IntegrationsOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/integrations-overview.module.js';
import { IntegrationsProvidersModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/integrations-providers.module.js';
import { WebhookDeliveriesRetriesModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/webhook-deliveries-retries.module.js';
import { WebhooksEndpointsModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/webhooks-endpoints.module.js';

const SUPERADMIN_INTEGRATIONS_SUBMODULES = [
  IntegrationsOverviewModule,
  IntegrationsProvidersModule,
  IntegrationsLogsModule,
  ApiAccessKeysModule,
  ApiRateLimitsPolicyModule,
  IntegrationEntitlementsPlanAccessModule,
  WebhooksEndpointsModule,
  WebhookDeliveriesRetriesModule,
] as const;

@Module({
  imports: [...SUPERADMIN_INTEGRATIONS_SUBMODULES],
  exports: [...SUPERADMIN_INTEGRATIONS_SUBMODULES],
})
export class SuperadminIntegrationsModule {}
