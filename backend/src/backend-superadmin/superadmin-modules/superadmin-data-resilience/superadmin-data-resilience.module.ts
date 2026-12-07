import { Module } from '@nestjs/common';
import { DataResiliencePostureModule } from './data-resilience-posture/data-resilience-posture.module.ts';

@Module({
  imports: [DataResiliencePostureModule],
  exports: [DataResiliencePostureModule],
})
export class SuperadminDataResilienceModule {}
