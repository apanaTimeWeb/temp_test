// RESPONSIBILITY: Autonomous NestJS sub-module wiring for account-registration.
// FLOW: AuthAccountRegistrationDomainModule -> AuthAccountRegistrationModule -> Controller + Service + Repos + Mapper
import { Module } from '@nestjs/common';
import { PublicAuthAccountRegistrationCommandController } from './registration-controllers/public-auth-account-registration-command.controller.ts';
import { PublicAuthRegistrationMapper } from './registration-mappers/public-auth-registration.mapper.ts';
import { PublicAuthRegistrationReadRepository } from './registration-repositories/public-auth-registration-read.repository.ts';
import { PublicAuthRegistrationWriteRepository } from './registration-repositories/public-auth-registration-write.repository.ts';
import { PublicAuthAccountRegistrationService } from './registration-services/public-auth-account-registration.service.ts';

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
