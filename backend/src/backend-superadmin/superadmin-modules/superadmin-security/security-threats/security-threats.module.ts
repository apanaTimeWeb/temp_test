// RESPONSIBILITY: Superadmin module artifact for security-threats.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminSecurityThreatsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-controllers/superadmin-security-threats-query.controller.js';
import { SuperadminSecurityThreatsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-controllers/superadmin-security-threats-command.controller.js';
import { SuperadminSecurityThreatsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';
import { SuperadminSecurityThreatsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-repositories/superadmin-security-threats-read.repository.js';

@Module({
  controllers: [SuperadminSecurityThreatsQueryController, SuperadminSecurityThreatsCommandController],
  providers: [SuperadminSecurityThreatsReadRepository, SuperadminSecurityThreatsService],
  exports: [SuperadminSecurityThreatsService],
})
export class SecurityThreatsModule {}
