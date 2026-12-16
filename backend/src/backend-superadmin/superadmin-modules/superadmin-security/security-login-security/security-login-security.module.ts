// RESPONSIBILITY: NestJS module wiring for security-login-security: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SecurityLoginSecurityModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSecurityLoginSecurityQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-controllers/superadmin-security-login-security-query.controller.js';
import { SuperadminSecurityLoginSecurityCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-controllers/superadmin-security-login-security-command.controller.js';
import { SuperadminSecurityLoginSecurityReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-repositories/superadmin-security-login-security-read.repository.js';
import { SuperadminSecurityLoginSecurityService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-services/superadmin-security-login-security.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [SuperadminSecurityLoginSecurityQueryController, SuperadminSecurityLoginSecurityCommandController],
  providers: [
    SuperadminSecurityLoginSecurityReadRepository,
    {
      provide: SuperadminSecurityLoginSecurityService,
      useFactory: (repo: SuperadminSecurityLoginSecurityReadRepository) =>
        new SuperadminSecurityLoginSecurityService(repo),
      inject: [SuperadminSecurityLoginSecurityReadRepository],
    },
  ],
  exports: [SuperadminSecurityLoginSecurityReadRepository, SuperadminSecurityLoginSecurityService],
})
export class SecurityLoginSecurityModule {}
