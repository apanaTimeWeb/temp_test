import { Module } from '@nestjs/common';
import { SuperadminSecurityMfaController } from './mfa-controllers/superadmin-security-mfa.controller.ts';
import { SuperadminSecurityMfaService } from './mfa-services/superadmin-security-mfa.service.ts';

@Module({
  controllers: [SuperadminSecurityMfaController],
  providers: [SuperadminSecurityMfaService],
  exports: [SuperadminSecurityMfaService],
})
export class SecurityMfaModule {}
