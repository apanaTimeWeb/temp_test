// RESPONSIBILITY: Superadmin module artifact for data-resilience-posture.module.ts.
import { Module } from '@nestjs/common';
import { SuperadminDataResilienceController } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-controllers/superadmin-data-resilience.controller.js';
import { SuperadminDataResilienceCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-controllers/superadmin-data-resilience-command.controller.js';
import { SuperadminDataResilienceRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-repositories/superadmin-data-resilience.repository.js';
import { SuperadminDataResilienceService } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-services/superadmin-data-resilience.service.js';

@Module({
  controllers: [SuperadminDataResilienceController, SuperadminDataResilienceCommandController],
  providers: [SuperadminDataResilienceRepository, SuperadminDataResilienceService],
  exports: [SuperadminDataResilienceRepository, SuperadminDataResilienceService],
})
export class DataResiliencePostureModule {}
