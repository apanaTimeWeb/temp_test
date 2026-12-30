// RESPONSIBILITY: NestJS module wiring for security-mfa: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SecurityMfaModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSecurityMfaQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-controllers/superadmin-security-mfa-query.controller.js';
import { SuperadminSecurityMfaCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-controllers/superadmin-security-mfa-command.controller.js';
import { SuperadminSecurityMfaSelfController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-controllers/superadmin-security-mfa-self.controller.js';
import { SuperadminSecurityMfaReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-repositories/superadmin-security-mfa-read.repository.js';
import { SuperadminSecurityMfaSelfRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-repositories/superadmin-security-mfa-self.repository.js';
import { SuperadminSecurityMfaService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [SuperadminSecurityMfaQueryController, SuperadminSecurityMfaCommandController, SuperadminSecurityMfaSelfController],
  providers: [
    SuperadminSecurityMfaReadRepository,
    SuperadminSecurityMfaSelfRepository,
    {
      provide: SuperadminSecurityMfaService,
      useFactory: (repo: SuperadminSecurityMfaReadRepository) =>
        new SuperadminSecurityMfaService(repo),
      inject: [SuperadminSecurityMfaReadRepository],
    },
  ],
  exports: [SuperadminSecurityMfaReadRepository, SuperadminSecurityMfaSelfRepository, SuperadminSecurityMfaService],
})
export class SecurityMfaModule {}
