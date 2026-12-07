import { Module } from '@nestjs/common';
import { SuperadminIntegrationsLogsController } from './logs-controllers/superadmin-integrations-logs.controller.ts';
import { SuperadminIntegrationsLogsService } from './logs-services/superadmin-integrations-logs.service.ts';

@Module({
  controllers: [SuperadminIntegrationsLogsController],
  providers: [SuperadminIntegrationsLogsService],
  exports: [SuperadminIntegrationsLogsService],
})
export class IntegrationsLogsModule {}
