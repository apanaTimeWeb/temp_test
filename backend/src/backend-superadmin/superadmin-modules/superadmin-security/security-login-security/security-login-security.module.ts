// RESPONSIBILITY: Superadmin module artifact for security-login-security.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminSecurityLoginSecurityQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-controllers/superadmin-security-login-security-query.controller.js';
import { SuperadminSecurityLoginSecurityCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-controllers/superadmin-security-login-security-command.controller.js';
import { SuperadminSecurityLoginSecurityService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-services/superadmin-security-login-security.service.js';

@Module({
  controllers: [SuperadminSecurityLoginSecurityQueryController, SuperadminSecurityLoginSecurityCommandController],
  providers: [SuperadminSecurityLoginSecurityService],
  exports: [SuperadminSecurityLoginSecurityService],
})
export class SecurityLoginSecurityModule {}
