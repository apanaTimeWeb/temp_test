import { Module } from '@nestjs/common';
import { ApiRateLimitsPolicyModule } from './api-rate-limits-policy/api-rate-limits-policy.module.ts';

@Module({
  imports: [ApiRateLimitsPolicyModule],
  exports: [ApiRateLimitsPolicyModule],
})
export class SuperadminApiRateLimitsModule {}
