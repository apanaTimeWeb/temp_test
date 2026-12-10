// RESPONSIBILITY: Pure NestJS aggregator module for auth-password-recovery.
// FLOW: BackendPublicAuthModule -> AuthPasswordRecoveryDomainModule -> AuthPasswordRecoveryModule

import { Module } from '@nestjs/common';

import { AuthPasswordRecoveryModule } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/auth-password-recovery.module.js';

@Module({
  imports: [AuthPasswordRecoveryModule],
  exports: [AuthPasswordRecoveryModule],
})
export class AuthPasswordRecoveryDomainModule {}
