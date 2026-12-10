// RESPONSIBILITY: Superadmin module artifact for security-overview.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminSecurityOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-controllers/superadmin-security-overview-query.controller.js';
import { SuperadminSecurityOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-services/superadmin-security-overview.service.js';

@Module({
  controllers: [SuperadminSecurityOverviewQueryController],
  providers: [SuperadminSecurityOverviewService],
  exports: [SuperadminSecurityOverviewService],
})
export class SecurityOverviewModule {}
