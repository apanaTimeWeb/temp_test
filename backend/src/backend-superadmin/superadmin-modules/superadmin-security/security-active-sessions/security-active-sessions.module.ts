import { Module } from '@nestjs/common';
import { SuperadminSecurityActiveSessionsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-controllers/superadmin-security-active-sessions-query.controller.js';
import { SuperadminSecurityActiveSessionsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-controllers/superadmin-security-active-sessions-command.controller.js';
import { SuperadminSecurityActiveSessionsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-services/superadmin-security-active-sessions.service.js';

@Module({
  controllers: [SuperadminSecurityActiveSessionsQueryController, SuperadminSecurityActiveSessionsCommandController],
  providers: [SuperadminSecurityActiveSessionsService],
  exports: [SuperadminSecurityActiveSessionsService],
})
export class SecurityActiveSessionsModule {}
