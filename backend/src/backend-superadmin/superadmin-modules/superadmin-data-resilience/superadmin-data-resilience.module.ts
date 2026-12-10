// RESPONSIBILITY: NestJS module wiring for superadmin-data-resilience.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> SuperadminDataResilienceModule -> controllers/providers

import { Module } from '@nestjs/common';

import { DataResiliencePostureModule } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/data-resilience-posture.module.js';

@Module({
  imports: [DataResiliencePostureModule],
  exports: [DataResiliencePostureModule],
})
export class SuperadminDataResilienceModule {}
