// RESPONSIBILITY: NestJS module wiring for security-overview: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SecurityOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminSecurityOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-controllers/superadmin-security-overview-query.controller.js';
import { SuperadminSecurityOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-read.repository.js';
import { SuperadminSecurityOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-services/superadmin-security-overview.service.js';

@Module({
  controllers: [SuperadminSecurityOverviewQueryController],
  providers: [SuperadminSecurityOverviewReadRepository, SuperadminSecurityOverviewService],
  exports: [SuperadminSecurityOverviewReadRepository, SuperadminSecurityOverviewService],
})
export class SecurityOverviewModule {}
