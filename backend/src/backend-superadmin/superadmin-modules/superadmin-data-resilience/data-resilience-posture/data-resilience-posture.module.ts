import { Module } from '@nestjs/common';
import { SuperadminDataResilienceController } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-controllers/superadmin-data-resilience.controller.js';
import { SuperadminDataResilienceRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-repositories/superadmin-data-resilience.repository.js';
import { SuperadminDataResilienceService } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-services/superadmin-data-resilience.service.js';

@Module({
  controllers: [SuperadminDataResilienceController],
  providers: [SuperadminDataResilienceRepository, SuperadminDataResilienceService],
  exports: [SuperadminDataResilienceRepository, SuperadminDataResilienceService],
})
export class DataResiliencePostureModule {}
