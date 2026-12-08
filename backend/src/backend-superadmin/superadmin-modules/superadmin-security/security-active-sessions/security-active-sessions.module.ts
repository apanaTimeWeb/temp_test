import { Module } from '@nestjs/common';
import { SuperadminSecurityActiveSessionsController } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-controllers/superadmin-security-active-sessions.controller.js';
import { SuperadminSecurityActiveSessionsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-services/superadmin-security-active-sessions.service.js';

@Module({
  controllers: [SuperadminSecurityActiveSessionsController],
  providers: [SuperadminSecurityActiveSessionsService],
  exports: [SuperadminSecurityActiveSessionsService],
})
export class SecurityActiveSessionsModule {}
