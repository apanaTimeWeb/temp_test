import { Module } from '@nestjs/common';
import { SuperadminDataResilienceController } from './posture-controllers/superadmin-data-resilience.controller.ts';
import { SuperadminDataResilienceRepository } from './posture-repositories/superadmin-data-resilience.repository.ts';
import { SuperadminDataResilienceService } from './posture-services/superadmin-data-resilience.service.ts';

@Module({
  controllers: [SuperadminDataResilienceController],
  providers: [SuperadminDataResilienceRepository, SuperadminDataResilienceService],
  exports: [SuperadminDataResilienceRepository, SuperadminDataResilienceService],
})
export class DataResiliencePostureModule {}
