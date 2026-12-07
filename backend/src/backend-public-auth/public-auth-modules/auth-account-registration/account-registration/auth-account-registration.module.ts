import { Module } from '@nestjs/common';
import { PublicAuthAccountRegistrationController } from './registration-controllers/public-auth-account-registration.controller.ts';
import { PublicAuthAccountRegistrationService } from './registration-services/public-auth-account-registration.service.ts';

@Module({
  controllers: [PublicAuthAccountRegistrationController],
  providers: [PublicAuthAccountRegistrationService],
  exports: [PublicAuthAccountRegistrationService],
})
export class AuthAccountRegistrationModule {}
