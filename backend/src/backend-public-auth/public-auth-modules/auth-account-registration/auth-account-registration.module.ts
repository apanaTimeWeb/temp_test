// RESPONSIBILITY: Pure NestJS aggregator module for auth-account-registration.
// FLOW: BackendPublicAuthModule -> AuthAccountRegistrationDomainModule -> AuthAccountRegistrationModule

import { Module } from '@nestjs/common';

import { AuthAccountRegistrationModule } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/auth-account-registration.module.js';

@Module({
  imports: [AuthAccountRegistrationModule],
  exports: [AuthAccountRegistrationModule],
})
export class AuthAccountRegistrationDomainModule {}
