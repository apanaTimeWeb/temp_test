// RESPONSIBILITY: NestJS module wiring for api-rate-limits-policy: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> ApiRateLimitsPolicyModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminApiRateLimitsPolicyQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-controllers/superadmin-api-rate-limits-policy-query.controller.js';
import { SuperadminApiRateLimitsPolicyCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-controllers/superadmin-api-rate-limits-policy-command.controller.js';
import { SuperadminApiRateLimitsPolicyRepository } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-repositories/superadmin-api-rate-limits-policy.repository.js';
import { SuperadminApiRateLimitsPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/policy-services/superadmin-api-rate-limits-policy.service.js';

@Module({
  controllers: [SuperadminApiRateLimitsPolicyQueryController, SuperadminApiRateLimitsPolicyCommandController],
  providers: [SuperadminApiRateLimitsPolicyRepository, SuperadminApiRateLimitsPolicyService],
  exports: [SuperadminApiRateLimitsPolicyRepository, SuperadminApiRateLimitsPolicyService],
})
export class ApiRateLimitsPolicyModule {}
