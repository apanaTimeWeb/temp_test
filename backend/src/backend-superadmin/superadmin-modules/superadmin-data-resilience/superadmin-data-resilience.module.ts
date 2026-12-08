import { Module } from '@nestjs/common';
import { DataResiliencePostureModule } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/data-resilience-posture.module.js';

@Module({
  imports: [DataResiliencePostureModule],
  exports: [DataResiliencePostureModule],
})
export class SuperadminDataResilienceModule {}
