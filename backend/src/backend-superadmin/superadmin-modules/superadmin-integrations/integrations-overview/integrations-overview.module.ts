// RESPONSIBILITY: Superadmin module artifact for integrations-overview.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminIntegrationsOverviewController } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-controllers/superadmin-integrations-overview.controller.js';
import { SuperadminIntegrationsOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-services/superadmin-integrations-overview.service.js';

@Module({
  controllers: [SuperadminIntegrationsOverviewController],
  providers: [SuperadminIntegrationsOverviewService],
  exports: [SuperadminIntegrationsOverviewService],
})
export class IntegrationsOverviewModule {}
