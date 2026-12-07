import { Module } from '@nestjs/common';
import { SuperadminIntegrationsOverviewController } from './overview-controllers/superadmin-integrations-overview.controller.ts';
import { SuperadminIntegrationsOverviewService } from './overview-services/superadmin-integrations-overview.service.ts';

@Module({
  controllers: [SuperadminIntegrationsOverviewController],
  providers: [SuperadminIntegrationsOverviewService],
  exports: [SuperadminIntegrationsOverviewService],
})
export class IntegrationsOverviewModule {}
