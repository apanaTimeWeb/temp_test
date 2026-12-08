import { Module } from '@nestjs/common';
import { SuperadminSecurityMfaQueryController, SuperadminSecurityMfaCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-controllers/superadmin-security-mfa.controller.js';
import { SuperadminSecurityMfaService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';

@Module({
  controllers: [SuperadminSecurityMfaQueryController, SuperadminSecurityMfaCommandController],
  providers: [SuperadminSecurityMfaService],
  exports: [SuperadminSecurityMfaService],
})
export class SecurityMfaModule {}
