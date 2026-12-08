import { Module } from '@nestjs/common';
import { SuperadminSecurityPasswordPolicyController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-controllers/superadmin-security-password-policy.controller.js';
import { SuperadminSecurityPasswordPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-services/superadmin-security-password-policy.service.js';

@Module({
  controllers: [SuperadminSecurityPasswordPolicyController],
  providers: [SuperadminSecurityPasswordPolicyService],
  exports: [SuperadminSecurityPasswordPolicyService],
})
export class SecurityPasswordPolicyModule {}
