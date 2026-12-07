import { Module } from '@nestjs/common';
import { SuperadminApiRateLimitsPolicyController } from './policy-controllers/superadmin-api-rate-limits-policy.controller.ts';
import { SuperadminApiRateLimitsPolicyService } from './policy-services/superadmin-api-rate-limits-policy.service.ts';

@Module({
  controllers: [SuperadminApiRateLimitsPolicyController],
  providers: [SuperadminApiRateLimitsPolicyService],
  exports: [SuperadminApiRateLimitsPolicyService],
})
export class ApiRateLimitsPolicyModule {}
