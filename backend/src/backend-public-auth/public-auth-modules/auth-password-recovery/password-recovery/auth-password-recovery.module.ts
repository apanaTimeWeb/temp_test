import { Module } from '@nestjs/common';
import { PublicAuthPasswordRecoveryController } from './recovery-controllers/public-auth-password-recovery.controller.ts';
import { PublicAuthPasswordRecoveryService } from './recovery-services/public-auth-password-recovery.service.ts';

@Module({
  controllers: [PublicAuthPasswordRecoveryController],
  providers: [PublicAuthPasswordRecoveryService],
  exports: [PublicAuthPasswordRecoveryService],
})
export class AuthPasswordRecoveryModule {}
