// RESPONSIBILITY: Superadmin module artifact for superadmin-api-rate-limits.module.ts.
import { Module } from '@nestjs/common';
import { ApiRateLimitsPolicyModule } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/api-rate-limits-policy.module.js';

@Module({
  imports: [ApiRateLimitsPolicyModule],
  exports: [ApiRateLimitsPolicyModule],
})
export class SuperadminApiRateLimitsModule {}
