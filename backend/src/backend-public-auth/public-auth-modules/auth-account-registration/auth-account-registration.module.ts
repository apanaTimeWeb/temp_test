// RESPONSIBILITY: Pure NestJS aggregator module for auth-account-registration.
// FLOW: BackendPublicAuthModule -> AuthAccountRegistrationDomainModule -> AuthAccountRegistrationModule
import { Module } from '@nestjs/common';
import { AuthAccountRegistrationModule } from './account-registration/auth-account-registration.module.ts';

@Module({
  imports: [AuthAccountRegistrationModule],
  exports: [AuthAccountRegistrationModule],
})
export class AuthAccountRegistrationDomainModule {}
