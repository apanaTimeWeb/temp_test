// RESPONSIBILITY: Top-level NestJS role module for backend-public-auth (Rule 0A, Rule 2).
// FLOW: AppModule -> BackendPublicAuthModule -> PublicAuthCoreModule + Domain Modules

import { Module } from '@nestjs/common';

import { PublicAuthCoreModule } from '@/backend-public-auth/public-auth-core/public-auth-core.module.js';

import { AuthAccountRegistrationDomainModule } from '@/backend-public-auth/public-auth-modules/auth-account-registration/auth-account-registration.module.js';
import { AuthPasswordRecoveryDomainModule } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/auth-password-recovery.module.js';
import { AuthPasswordResetDomainModule } from '@/backend-public-auth/public-auth-modules/auth-password-reset/auth-password-reset.module.js';
import { AuthSignInDomainModule } from '@/backend-public-auth/public-auth-modules/auth-sign-in/auth-sign-in.module.js';

@Module({
  imports: [
    PublicAuthCoreModule,
    AuthSignInDomainModule,
    AuthAccountRegistrationDomainModule,
    AuthPasswordRecoveryDomainModule,
    AuthPasswordResetDomainModule,
  ],
  exports: [
    PublicAuthCoreModule,
    AuthSignInDomainModule,
    AuthAccountRegistrationDomainModule,
    AuthPasswordRecoveryDomainModule,
    AuthPasswordResetDomainModule,
  ],
})
export class BackendPublicAuthModule {}
