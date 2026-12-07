import { Module } from '@nestjs/common';
import { SuperadminSystemHealthOverviewController } from './health-overview-controllers/superadmin-system-health-overview.controller.ts';
import { SuperadminSystemHealthOverviewService } from './health-overview-services/superadmin-system-health-overview.service.ts';

@Module({
  controllers: [SuperadminSystemHealthOverviewController],
  providers: [SuperadminSystemHealthOverviewService],
  exports: [SuperadminSystemHealthOverviewService],
})
export class SystemHealthOverviewModule {}
