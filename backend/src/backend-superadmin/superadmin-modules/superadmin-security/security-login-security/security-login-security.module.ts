// RESPONSIBILITY: NestJS module wiring for security-login-security: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SecurityLoginSecurityModule -> controllers/providers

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
