import { Body, Controller, Headers, Post } from '@nestjs/common';
import { PublicAuthPasswordResetService } from '../reset-services/public-auth-password-reset.service.ts';

@Controller('auth')
export class PublicAuthPasswordResetController {
  constructor(private readonly service: PublicAuthPasswordResetService) {}

  @Post('reset-password')
  resetPassword(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: unknown,
  ) {
    return this.service.resetPassword(body, idempotencyKey);
  }
}
