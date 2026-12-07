// RESPONSIBILITY: Autonomous NestJS sub-module wiring for password-reset.
// FLOW: AuthPasswordResetDomainModule -> AuthPasswordResetModule -> Controller + Service + Repos + Mapper
import { Module } from '@nestjs/common';
import { PublicAuthPasswordResetCommandController } from './reset-controllers/public-auth-password-reset-command.controller.ts';
import { PublicAuthPasswordResetMapper } from './reset-mappers/public-auth-password-reset.mapper.ts';
import { PublicAuthPasswordResetReadRepository } from './reset-repositories/public-auth-password-reset-read.repository.ts';
import { PublicAuthPasswordResetWriteRepository } from './reset-repositories/public-auth-password-reset-write.repository.ts';
import { PublicAuthPasswordResetService } from './reset-services/public-auth-password-reset.service.ts';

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
