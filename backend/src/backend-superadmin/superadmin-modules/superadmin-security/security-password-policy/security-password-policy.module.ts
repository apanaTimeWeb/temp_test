// RESPONSIBILITY: Superadmin module artifact for security-password-policy.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminSecurityPasswordPolicyQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-controllers/superadmin-security-password-policy-query.controller.js';
import { SuperadminSecurityPasswordPolicyCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-controllers/superadmin-security-password-policy-command.controller.js';
import { SuperadminSecurityPasswordPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-services/superadmin-security-password-policy.service.js';

@Module({
  controllers: [SuperadminSecurityPasswordPolicyQueryController, SuperadminSecurityPasswordPolicyCommandController],
  providers: [SuperadminSecurityPasswordPolicyService],
  exports: [SuperadminSecurityPasswordPolicyService],
})
export class SecurityPasswordPolicyModule {}
