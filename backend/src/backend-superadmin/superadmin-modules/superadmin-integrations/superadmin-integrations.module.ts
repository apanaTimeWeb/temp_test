// RESPONSIBILITY: NestJS module wiring for superadmin-integrations.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminIntegrationsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { IntegrationsLogsModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-logs/integrations-logs.module.js';
import { IntegrationsOverviewModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/integrations-overview.module.js';
import { IntegrationsProvidersModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/integrations-providers.module.js';

@Module({
  imports: [
    IntegrationsOverviewModule,
    IntegrationsProvidersModule,
    IntegrationsLogsModule,
  ],
  exports: [
    IntegrationsOverviewModule,
    IntegrationsProvidersModule,
    IntegrationsLogsModule,
  ],
})
export class SuperadminIntegrationsModule {}
