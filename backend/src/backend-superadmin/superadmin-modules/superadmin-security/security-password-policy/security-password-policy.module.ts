// RESPONSIBILITY: NestJS module wiring for security-password-policy: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SecurityPasswordPolicyModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminSecurityPasswordPolicyQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-controllers/superadmin-security-password-policy-query.controller.js';
import { SuperadminSecurityPasswordPolicyCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-controllers/superadmin-security-password-policy-command.controller.js';
import { SuperadminSecurityPasswordPolicyReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-repositories/superadmin-security-password-policy-read.repository.js';
import { SuperadminSecurityPasswordPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-services/superadmin-security-password-policy.service.js';

@Module({
  controllers: [SuperadminSecurityPasswordPolicyQueryController, SuperadminSecurityPasswordPolicyCommandController],
  providers: [SuperadminSecurityPasswordPolicyReadRepository, SuperadminSecurityPasswordPolicyService],
  exports: [SuperadminSecurityPasswordPolicyReadRepository, SuperadminSecurityPasswordPolicyService],
})
export class SecurityPasswordPolicyModule {}
