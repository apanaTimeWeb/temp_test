// RESPONSIBILITY: Pure NestJS aggregator module for auth-password-reset.
// FLOW: BackendPublicAuthModule -> AuthPasswordResetDomainModule -> AuthPasswordResetModule

import { Module } from '@nestjs/common';

import { AuthPasswordResetModule } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/auth-password-reset.module.js';

@Module({
  imports: [AuthPasswordResetModule],
  exports: [AuthPasswordResetModule],
})
export class AuthPasswordResetDomainModule {}
