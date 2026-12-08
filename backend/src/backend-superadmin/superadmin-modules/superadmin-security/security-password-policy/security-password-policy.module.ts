import { Module } from '@nestjs/common';
import { SuperadminSecurityPasswordPolicyQueryController, SuperadminSecurityPasswordPolicyCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-controllers/superadmin-security-password-policy.controller.js';
import { SuperadminSecurityPasswordPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-services/superadmin-security-password-policy.service.js';

@Module({
  controllers: [SuperadminSecurityPasswordPolicyQueryController, SuperadminSecurityPasswordPolicyCommandController],
  providers: [SuperadminSecurityPasswordPolicyService],
  exports: [SuperadminSecurityPasswordPolicyService],
})
export class SecurityPasswordPolicyModule {}
