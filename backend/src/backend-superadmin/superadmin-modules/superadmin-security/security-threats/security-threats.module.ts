import { Module } from '@nestjs/common';
import { SuperadminSecurityThreatsController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-controllers/superadmin-security-threats.controller.js';
import { SuperadminSecurityThreatsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';

@Module({
  controllers: [SuperadminSecurityThreatsController],
  providers: [SuperadminSecurityThreatsService],
  exports: [SuperadminSecurityThreatsService],
})
export class SecurityThreatsModule {}
