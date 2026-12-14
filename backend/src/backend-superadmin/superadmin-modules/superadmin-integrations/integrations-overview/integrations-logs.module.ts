// RESPONSIBILITY: NestJS module wiring for integrations-logs: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> IntegrationsLogsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminIntegrationsLogsController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-controllers/superadmin-integrations-logs.controller.js';
import { SuperadminIntegrationsLogsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-repositories/superadmin-integrations-logs-store.repository.js';
import { SuperadminIntegrationsLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-services/superadmin-integrations-logs.service.js';

@Module({
  controllers: [SuperadminIntegrationsLogsController],
  providers: [SuperadminIntegrationsLogsStoreRepository, SuperadminIntegrationsLogsService],
  exports: [SuperadminIntegrationsLogsService],
})
export class IntegrationsLogsModule {}
