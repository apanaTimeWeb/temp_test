// RESPONSIBILITY: NestJS module wiring for security-mfa: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SecurityMfaModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminSecurityMfaQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-controllers/superadmin-security-mfa-query.controller.js';
import { SuperadminSecurityMfaCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-controllers/superadmin-security-mfa-command.controller.js';
import { SuperadminSecurityMfaReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-repositories/superadmin-security-mfa-read.repository.js';
import { SuperadminSecurityMfaService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';

@Module({
  controllers: [SuperadminSecurityMfaQueryController, SuperadminSecurityMfaCommandController],
  providers: [SuperadminSecurityMfaReadRepository, SuperadminSecurityMfaService],
  exports: [SuperadminSecurityMfaReadRepository, SuperadminSecurityMfaService],
})
export class SecurityMfaModule {}
