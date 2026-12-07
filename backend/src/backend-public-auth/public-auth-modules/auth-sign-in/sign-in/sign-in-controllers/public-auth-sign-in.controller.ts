import { Body, Controller, Headers, Post } from '@nestjs/common';
import { PublicAuthSignInService } from '../sign-in-services/public-auth-sign-in.service.ts';

@Controller('auth')
export class PublicAuthSignInController {
  constructor(private readonly service: PublicAuthSignInService) {}

  @Post('login')
  login(@Headers('idempotency-key') idempotencyKey: string | undefined, @Body() body: unknown) {
    return this.service.login(body, idempotencyKey);
  }
}
