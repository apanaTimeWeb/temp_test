import { Module } from '@nestjs/common';
import { SuperadminSecurityActiveSessionsController } from './active-sessions-controllers/superadmin-security-active-sessions.controller.ts';
import { SuperadminSecurityActiveSessionsService } from './active-sessions-services/superadmin-security-active-sessions.service.ts';

@Module({
  controllers: [SuperadminSecurityActiveSessionsController],
  providers: [SuperadminSecurityActiveSessionsService],
  exports: [SuperadminSecurityActiveSessionsService],
})
export class SecurityActiveSessionsModule {}
