import { Module } from '@nestjs/common';
import { SuperadminDataResilienceController } from './posture-controllers/superadmin-data-resilience.controller.ts';
import { SuperadminDataResilienceService } from './posture-services/superadmin-data-resilience.service.ts';

@Module({
  controllers: [SuperadminDataResilienceController],
  providers: [SuperadminDataResilienceService],
  exports: [SuperadminDataResilienceService],
})
export class DataResiliencePostureModule {}
