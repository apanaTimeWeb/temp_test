import { Module } from '@nestjs/common';
import { SuperadminSecurityLoginSecurityController } from './login-security-controllers/superadmin-security-login-security.controller.ts';
import { SuperadminSecurityLoginSecurityService } from './login-security-services/superadmin-security-login-security.service.ts';

@Module({
  controllers: [SuperadminSecurityLoginSecurityController],
  providers: [SuperadminSecurityLoginSecurityService],
  exports: [SuperadminSecurityLoginSecurityService],
})
export class SecurityLoginSecurityModule {}
