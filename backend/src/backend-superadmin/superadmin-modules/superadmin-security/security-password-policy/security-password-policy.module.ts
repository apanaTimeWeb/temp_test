import { Module } from '@nestjs/common';
import { SuperadminSecurityPasswordPolicyController } from './password-policy-controllers/superadmin-security-password-policy.controller.ts';
import { SuperadminSecurityPasswordPolicyService } from './password-policy-services/superadmin-security-password-policy.service.ts';

@Module({
  controllers: [SuperadminSecurityPasswordPolicyController],
  providers: [SuperadminSecurityPasswordPolicyService],
  exports: [SuperadminSecurityPasswordPolicyService],
})
export class SecurityPasswordPolicyModule {}
