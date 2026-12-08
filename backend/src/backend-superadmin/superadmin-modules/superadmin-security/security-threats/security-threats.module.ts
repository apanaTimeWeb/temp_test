import { Module } from '@nestjs/common';
import { SuperadminSecurityThreatsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-controllers/superadmin-security-threats-query.controller.js';
import { SuperadminSecurityThreatsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-controllers/superadmin-security-threats-command.controller.js';
import { SuperadminSecurityThreatsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';

@Module({
  controllers: [SuperadminSecurityThreatsQueryController, SuperadminSecurityThreatsCommandController],
  providers: [SuperadminSecurityThreatsService],
  exports: [SuperadminSecurityThreatsService],
})
export class SecurityThreatsModule {}
