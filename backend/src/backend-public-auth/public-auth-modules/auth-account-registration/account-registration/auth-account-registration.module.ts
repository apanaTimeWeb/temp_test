// RESPONSIBILITY: Autonomous NestJS sub-module wiring for account-registration.
// FLOW: AuthAccountRegistrationDomainModule -> AuthAccountRegistrationModule -> Controller + Service + Repos + Mapper

import { Module } from '@nestjs/common';

import { PublicAuthAccountRegistrationCommandController } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-controllers/public-auth-account-registration-command.controller.js';
import { PublicAuthRegistrationMapper } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-mappers/public-auth-registration.mapper.js';
import { PublicAuthRegistrationReadRepository } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-repositories/public-auth-registration-read.repository.js';
import { PublicAuthRegistrationWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-repositories/public-auth-registration-write.repository.js';
import { PublicAuthAccountRegistrationService } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-services/public-auth-account-registration.service.js';

@Module({
  controllers: [PublicAuthAccountRegistrationCommandController],
  providers: [
    PublicAuthRegistrationMapper,
    PublicAuthRegistrationReadRepository,
    PublicAuthRegistrationWriteRepository,
    PublicAuthAccountRegistrationService,
  ],
  exports: [PublicAuthAccountRegistrationService],
})
export class AuthAccountRegistrationModule {}
