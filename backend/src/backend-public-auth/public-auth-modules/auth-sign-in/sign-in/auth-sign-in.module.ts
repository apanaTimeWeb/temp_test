import { Module } from '@nestjs/common';
import { PublicAuthSignInController } from './sign-in-controllers/public-auth-sign-in.controller.ts';
import { PublicAuthSignInService } from './sign-in-services/public-auth-sign-in.service.ts';

@Module({
  controllers: [PublicAuthSignInController],
  providers: [PublicAuthSignInService],
  exports: [PublicAuthSignInService],
})
export class AuthSignInModule {}
