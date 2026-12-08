import { Module } from '@nestjs/common';
import { SuperadminSystemHealthOverviewController } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-controllers/superadmin-system-health-overview.controller.js';
import { SuperadminSystemHealthOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-services/superadmin-system-health-overview.service.js';

@Module({
  controllers: [SuperadminSystemHealthOverviewController],
  providers: [SuperadminSystemHealthOverviewService],
  exports: [SuperadminSystemHealthOverviewService],
})
export class SystemHealthOverviewModule {}
