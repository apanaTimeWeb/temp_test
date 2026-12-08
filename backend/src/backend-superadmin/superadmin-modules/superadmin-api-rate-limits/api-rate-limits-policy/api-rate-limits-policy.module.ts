import { Module } from '@nestjs/common';
import { SuperadminApiRateLimitsPolicyQueryController, SuperadminApiRateLimitsPolicyCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-controllers/superadmin-api-rate-limits-policy.controller.js';
import { SuperadminApiRateLimitsPolicyRepository } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-repositories/superadmin-api-rate-limits-policy.repository.js';
import { SuperadminApiRateLimitsPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-services/superadmin-api-rate-limits-policy.service.js';

@Module({
  controllers: [SuperadminApiRateLimitsPolicyQueryController, SuperadminApiRateLimitsPolicyCommandController],
  providers: [SuperadminApiRateLimitsPolicyRepository, SuperadminApiRateLimitsPolicyService],
  exports: [SuperadminApiRateLimitsPolicyRepository, SuperadminApiRateLimitsPolicyService],
})
export class ApiRateLimitsPolicyModule {}
