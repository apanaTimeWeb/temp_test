// RESPONSIBILITY: Pure NestJS aggregator module for auth-password-recovery.
// FLOW: BackendPublicAuthModule -> AuthPasswordRecoveryDomainModule -> AuthPasswordRecoveryModule
import { Module } from '@nestjs/common';
import { AuthPasswordRecoveryModule } from './password-recovery/auth-password-recovery.module.ts';

@Module({
  imports: [AuthPasswordRecoveryModule],
  exports: [AuthPasswordRecoveryModule],
})
export class AuthPasswordRecoveryDomainModule {}
