// RESPONSIBILITY: Superadmin module artifact for integrations-logs.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminIntegrationsLogsController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-logs/logs-controllers/superadmin-integrations-logs.controller.js';
import { SuperadminIntegrationsLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-logs/logs-services/superadmin-integrations-logs.service.js';

@Module({
  controllers: [SuperadminIntegrationsLogsController],
  providers: [SuperadminIntegrationsLogsService],
  exports: [SuperadminIntegrationsLogsService],
})
export class IntegrationsLogsModule {}
