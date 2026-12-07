// RESPONSIBILITY: Autonomous NestJS sub-module wiring for password-recovery.
// FLOW: AuthPasswordRecoveryDomainModule -> AuthPasswordRecoveryModule -> Controller + Service + Repos + Mapper
import { Module } from '@nestjs/common';
import { PublicAuthPasswordRecoveryCommandController } from './recovery-controllers/public-auth-password-recovery-command.controller.ts';
import { PublicAuthPasswordRecoveryMapper } from './recovery-mappers/public-auth-password-recovery.mapper.ts';
import { PublicAuthPasswordRecoveryReadRepository } from './recovery-repositories/public-auth-password-recovery-read.repository.ts';
import { PublicAuthPasswordRecoveryWriteRepository } from './recovery-repositories/public-auth-password-recovery-write.repository.ts';
import { PublicAuthPasswordRecoveryService } from './recovery-services/public-auth-password-recovery.service.ts';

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
