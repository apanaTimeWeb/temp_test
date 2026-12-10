// RESPONSIBILITY: Autonomous NestJS sub-module wiring for password-reset.
// FLOW: AuthPasswordResetDomainModule -> AuthPasswordResetModule -> Controller + Service + Repos + Mapper

import { Module } from '@nestjs/common';

import { PublicAuthPasswordResetCommandController } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-controllers/public-auth-password-reset-command.controller.js';
import { PublicAuthPasswordResetMapper } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-mappers/public-auth-password-reset.mapper.js';
import { PublicAuthPasswordResetReadRepository } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-repositories/public-auth-password-reset-read.repository.js';
import { PublicAuthPasswordResetWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-repositories/public-auth-password-reset-write.repository.js';
import { PublicAuthPasswordResetService } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-services/public-auth-password-reset.service.js';

@Module({
  controllers: [PublicAuthPasswordResetCommandController],
  providers: [
    PublicAuthPasswordResetMapper,
    PublicAuthPasswordResetReadRepository,
    PublicAuthPasswordResetWriteRepository,
    PublicAuthPasswordResetService,
  ],
  exports: [PublicAuthPasswordResetService],
})
export class AuthPasswordResetModule {}
