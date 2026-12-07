// RESPONSIBILITY: Pure NestJS aggregator module for auth-password-reset.
// FLOW: BackendPublicAuthModule -> AuthPasswordResetDomainModule -> AuthPasswordResetModule
import { Module } from '@nestjs/common';
import { AuthPasswordResetModule } from './password-reset/auth-password-reset.module.ts';

@Module({
  imports: [AuthPasswordResetModule],
  exports: [AuthPasswordResetModule],
})
export class AuthPasswordResetDomainModule {}
