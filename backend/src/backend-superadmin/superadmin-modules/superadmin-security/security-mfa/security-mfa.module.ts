// RESPONSIBILITY: Superadmin module artifact for security-mfa.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminSecurityMfaQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-controllers/superadmin-security-mfa-query.controller.js';
import { SuperadminSecurityMfaCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-controllers/superadmin-security-mfa-command.controller.js';
import { SuperadminSecurityMfaService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';

@Module({
  controllers: [SuperadminSecurityMfaQueryController, SuperadminSecurityMfaCommandController],
  providers: [SuperadminSecurityMfaService],
  exports: [SuperadminSecurityMfaService],
})
export class SecurityMfaModule {}
