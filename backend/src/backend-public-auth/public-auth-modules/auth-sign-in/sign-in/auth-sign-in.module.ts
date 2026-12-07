// RESPONSIBILITY: Autonomous NestJS sub-module wiring for auth-sign-in.
// FLOW: AuthSignInDomainModule -> AuthSignInModule -> CommandController + Service + Repositories + Mapper
import { Module } from '@nestjs/common';
import { PublicAuthSignInCommandController } from './sign-in-controllers/public-auth-sign-in-command.controller.ts';
import { PublicAuthSignInMapper } from './sign-in-mappers/public-auth-sign-in.mapper.ts';
import { PublicAuthSignInReadRepository } from './sign-in-repositories/public-auth-sign-in-read.repository.ts';
import { PublicAuthSignInWriteRepository } from './sign-in-repositories/public-auth-sign-in-write.repository.ts';
import { PublicAuthSignInService } from './sign-in-services/public-auth-sign-in.service.ts';

@Module({
  controllers: [PublicAuthSignInCommandController],
  providers: [
    PublicAuthSignInMapper,
    PublicAuthSignInReadRepository,
    PublicAuthSignInWriteRepository,
    PublicAuthSignInService,
  ],
  exports: [PublicAuthSignInService],
})
export class AuthSignInModule {}
