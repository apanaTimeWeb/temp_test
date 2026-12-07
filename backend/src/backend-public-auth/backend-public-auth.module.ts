import { Module } from '@nestjs/common';
import { AuthAccountRegistrationModule } from './public-auth-modules/auth-account-registration/account-registration/auth-account-registration.module.ts';
import { AuthPasswordRecoveryModule } from './public-auth-modules/auth-password-recovery/password-recovery/auth-password-recovery.module.ts';
import { AuthPasswordResetModule } from './public-auth-modules/auth-password-reset/password-reset/auth-password-reset.module.ts';
import { AuthSignInModule } from './public-auth-modules/auth-sign-in/sign-in/auth-sign-in.module.ts';

@Module({
  imports: [
    AuthSignInModule,
    AuthAccountRegistrationModule,
    AuthPasswordRecoveryModule,
    AuthPasswordResetModule,
  ],
  exports: [
    AuthSignInModule,
    AuthAccountRegistrationModule,
    AuthPasswordRecoveryModule,
    AuthPasswordResetModule,
  ],
})
export class BackendPublicAuthModule {}
