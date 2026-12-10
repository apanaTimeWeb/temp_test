// RESPONSIBILITY: NestJS module wiring for superadmin-api-rate-limits.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminApiRateLimitsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ApiRateLimitsPolicyModule } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/api-rate-limits-policy.module.js';

@Module({
  imports: [ApiRateLimitsPolicyModule],
  exports: [ApiRateLimitsPolicyModule],
})
export class SuperadminApiRateLimitsModule {}
