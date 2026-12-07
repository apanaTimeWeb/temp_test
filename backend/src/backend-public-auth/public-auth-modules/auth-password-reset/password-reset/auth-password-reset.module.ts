import { Module } from '@nestjs/common';
import { PublicAuthPasswordResetController } from './reset-controllers/public-auth-password-reset.controller.ts';
import { PublicAuthPasswordResetService } from './reset-services/public-auth-password-reset.service.ts';

@Module({
  controllers: [PublicAuthPasswordResetController],
  providers: [PublicAuthPasswordResetService],
  exports: [PublicAuthPasswordResetService],
})
export class AuthPasswordResetModule {}
