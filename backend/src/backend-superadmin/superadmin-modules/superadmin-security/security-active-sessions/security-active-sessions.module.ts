// RESPONSIBILITY: NestJS module wiring for security-active-sessions: registers controllers, fail-closed PostgreSQL repository, and service.
import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminSecurityActiveSessionsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-controllers/superadmin-security-active-sessions-command.controller.js';
import { SuperadminSecurityActiveSessionsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-controllers/superadmin-security-active-sessions-query.controller.js';
import { SuperadminSecurityActiveSessionsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-repositories/superadmin-security-active-sessions-read.repository.js';
import { SuperadminSecurityActiveSessionsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-services/superadmin-security-active-sessions.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [
    SuperadminSecurityActiveSessionsQueryController,
    SuperadminSecurityActiveSessionsCommandController,
  ],
  providers: [
    SuperadminSecurityActiveSessionsReadRepository,
    {
      provide: SuperadminSecurityActiveSessionsService,
      inject: [SuperadminSecurityActiveSessionsReadRepository],
      useFactory: (repo: SuperadminSecurityActiveSessionsReadRepository) =>
        new SuperadminSecurityActiveSessionsService(repo),
    },
  ],
  exports: [SuperadminSecurityActiveSessionsService],
})
export class SecurityActiveSessionsModule {}
