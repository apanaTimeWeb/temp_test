import { Module } from '@nestjs/common';
import { SuperadminSecurityOverviewQueryController } from './overview-controllers/superadmin-security-overview-query.controller.ts';
import { SuperadminSecurityOverviewService } from './overview-services/superadmin-security-overview.service.ts';

@Module({
  controllers: [SuperadminSecurityOverviewQueryController],
  providers: [SuperadminSecurityOverviewService],
  exports: [SuperadminSecurityOverviewService],
})
export class SecurityOverviewModule {}
