// RESPONSIBILITY: Autonomous NestJS sub-module wiring for auth-sign-in.
// FLOW: AuthSignInDomainModule -> AuthSignInModule -> CommandController + Services + Repositories + Mapper

import { Module } from '@nestjs/common';

import { PublicAuthSignInCommandController } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-controllers/public-auth-sign-in-command.controller.js';
import { PublicAuthSignInMapper } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-mappers/public-auth-sign-in.mapper.js';
import { PublicAuthSignInReadRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-read.repository.js';
import { PublicAuthSignInSessionReadRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-session-read.repository.js';
import { PublicAuthSignInWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-write.repository.js';
import { PublicAuthSignInSessionRefreshService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in-session-refresh.service.js';
import { PublicAuthSignInService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in.service.js';

@Module({
  controllers: [PublicAuthSignInCommandController],
  providers: [
    PublicAuthSignInMapper,
    PublicAuthSignInReadRepository,
    PublicAuthSignInSessionReadRepository,
    PublicAuthSignInWriteRepository,
    PublicAuthSignInSessionRefreshService,
    PublicAuthSignInService,
  ],
  exports: [PublicAuthSignInService, PublicAuthSignInSessionRefreshService],
})
export class AuthSignInModule {}
