// RESPONSIBILITY: NestJS module wiring for security-threats: registers SuperadminCoreModule, controllers, repository, and service.
// FLOW: superadmin domain aggregator module -> SecurityThreatsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSecurityThreatsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-controllers/superadmin-security-threats-command.controller.js';
import { SuperadminSecurityThreatsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-controllers/superadmin-security-threats-query.controller.js';
import { SuperadminSecurityThreatsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-repositories/superadmin-security-threats-read.repository.js';
import { SuperadminSecurityThreatsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [SuperadminSecurityThreatsQueryController, SuperadminSecurityThreatsCommandController],
  providers: [
    SuperadminSecurityThreatsReadRepository,
    {
      provide: SuperadminSecurityThreatsService,
      useFactory: (repository: SuperadminSecurityThreatsReadRepository) =>
        new SuperadminSecurityThreatsService(repository),
      inject: [SuperadminSecurityThreatsReadRepository],
    },
  ],
  exports: [SuperadminSecurityThreatsReadRepository, SuperadminSecurityThreatsService],
})
export class SecurityThreatsModule {}
