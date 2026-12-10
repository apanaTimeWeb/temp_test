// RESPONSIBILITY: Autonomous NestJS sub-module wiring for password-recovery.
// FLOW: AuthPasswordRecoveryDomainModule -> AuthPasswordRecoveryModule -> Controller + Service + Repos + Mapper

import { Module } from '@nestjs/common';

import { PublicAuthPasswordRecoveryCommandController } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-controllers/public-auth-password-recovery-command.controller.js';
import { PublicAuthPasswordRecoveryMapper } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-mappers/public-auth-password-recovery.mapper.js';
import { PublicAuthPasswordRecoveryReadRepository } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-repositories/public-auth-password-recovery-read.repository.js';
import { PublicAuthPasswordRecoveryWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-repositories/public-auth-password-recovery-write.repository.js';
import { PublicAuthPasswordRecoveryService } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-services/public-auth-password-recovery.service.js';

@Module({
  controllers: [PublicAuthPasswordRecoveryCommandController],
  providers: [
    PublicAuthPasswordRecoveryMapper,
    PublicAuthPasswordRecoveryReadRepository,
    PublicAuthPasswordRecoveryWriteRepository,
    PublicAuthPasswordRecoveryService,
  ],
  exports: [PublicAuthPasswordRecoveryService],
})
export class AuthPasswordRecoveryModule {}
