import { Module } from '@nestjs/common';
import { SuperadminSecurityThreatsQueryController, SuperadminSecurityThreatsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-controllers/superadmin-security-threats.controller.js';
import { SuperadminSecurityThreatsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';

@Module({
  controllers: [SuperadminSecurityThreatsQueryController, SuperadminSecurityThreatsCommandController],
  providers: [SuperadminSecurityThreatsService],
  exports: [SuperadminSecurityThreatsService],
})
export class SecurityThreatsModule {}
