import { Module } from '@nestjs/common';
import { SuperadminApiRateLimitsPolicyController } from './policy-controllers/superadmin-api-rate-limits-policy.controller.ts';
import { SuperadminApiRateLimitsPolicyRepository } from './policy-repositories/superadmin-api-rate-limits-policy.repository.ts';
import { SuperadminApiRateLimitsPolicyService } from './policy-services/superadmin-api-rate-limits-policy.service.ts';

@Module({
  controllers: [SuperadminApiRateLimitsPolicyController],
  providers: [SuperadminApiRateLimitsPolicyRepository, SuperadminApiRateLimitsPolicyService],
  exports: [SuperadminApiRateLimitsPolicyRepository, SuperadminApiRateLimitsPolicyService],
})
export class ApiRateLimitsPolicyModule {}
