import { Body, Controller, Headers, Post } from '@nestjs/common';
import { PublicAuthPasswordRecoveryService } from '../recovery-services/public-auth-password-recovery.service.ts';

@Controller('auth')
export class PublicAuthPasswordRecoveryController {
  constructor(private readonly service: PublicAuthPasswordRecoveryService) {}

  @Post('forgot-password')
  requestRecovery(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: unknown,
  ) {
    return this.service.requestRecovery(body, idempotencyKey);
  }
}
