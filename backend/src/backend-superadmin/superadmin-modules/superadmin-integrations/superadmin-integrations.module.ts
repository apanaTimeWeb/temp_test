import { Module } from '@nestjs/common';
import { IntegrationsLogsModule } from './integrations-logs/integrations-logs.module.ts';
import { IntegrationsOverviewModule } from './integrations-overview/integrations-overview.module.ts';
import { IntegrationsProvidersModule } from './integrations-providers/integrations-providers.module.ts';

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
