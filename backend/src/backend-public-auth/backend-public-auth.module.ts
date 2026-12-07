// RESPONSIBILITY: Top-level NestJS role module for backend-public-auth (Rule 0A, Rule 2).
// FLOW: AppModule -> BackendPublicAuthModule -> PublicAuthCoreModule + Domain Modules
import { Module } from '@nestjs/common';
import { PublicAuthCoreModule } from './public-auth-core/public-auth-core.module.ts';
import { AuthAccountRegistrationDomainModule } from './public-auth-modules/auth-account-registration/auth-account-registration.module.ts';
import { AuthPasswordRecoveryDomainModule } from './public-auth-modules/auth-password-recovery/auth-password-recovery.module.ts';
import { AuthPasswordResetDomainModule } from './public-auth-modules/auth-password-reset/auth-password-reset.module.ts';
import { AuthSignInDomainModule } from './public-auth-modules/auth-sign-in/auth-sign-in.module.ts';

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
