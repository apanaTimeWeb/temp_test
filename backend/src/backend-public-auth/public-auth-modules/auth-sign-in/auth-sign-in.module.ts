// RESPONSIBILITY: Pure NestJS aggregator module for the auth-sign-in domain.
// FLOW: BackendPublicAuthModule -> AuthSignInDomainModule -> AuthSignInModule
import { Module } from '@nestjs/common';
import { AuthSignInModule } from './sign-in/auth-sign-in.module.ts';

/**
 * Domain aggregator module for auth-sign-in.
 * Contains zero controllers, services, or repositories directly (Domain Quarantine Rule 0A.2).
 */
@Module({
  imports: [AuthSignInModule],
  exports: [AuthSignInModule],
})
export class AuthSignInDomainModule {}
