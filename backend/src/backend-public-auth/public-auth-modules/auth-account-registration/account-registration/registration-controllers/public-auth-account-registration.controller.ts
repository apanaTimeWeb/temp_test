import { Body, Controller, Headers, Post } from '@nestjs/common';
import { PublicAuthAccountRegistrationService } from '../registration-services/public-auth-account-registration.service.ts';

@Controller('auth')
export class PublicAuthAccountRegistrationController {
  constructor(private readonly service: PublicAuthAccountRegistrationService) {}

  @Post('signup')
  register(@Headers('idempotency-key') idempotencyKey: string | undefined, @Body() body: unknown) {
    return this.service.register(body, idempotencyKey);
  }
}
