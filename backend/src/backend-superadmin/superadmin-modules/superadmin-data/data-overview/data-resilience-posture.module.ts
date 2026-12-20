// RESPONSIBILITY: NestJS module wiring for data-overview (data-resilience-posture): registers its controllers, services, and repositories.
// FLOW: superadmin domain aggregator module -> DataResiliencePostureModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminDataResilienceController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-controllers/superadmin-data-resilience.controller.js';
import { SuperadminDataResilienceCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-controllers/superadmin-data-resilience-command.controller.js';
import { SuperadminDataResilienceReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience-read.repository.js';
import { SuperadminDataResilienceRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience.repository.js';
import { SuperadminDataResilienceService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-services/superadmin-data-resilience.service.js';

@Module({
  controllers: [SuperadminDataResilienceController, SuperadminDataResilienceCommandController],
  providers: [
    SuperadminDataResilienceReadRepository,
    SuperadminDataResilienceRepository,
    SuperadminDataResilienceService,
  ],
  exports: [SuperadminDataResilienceRepository, SuperadminDataResilienceService],
})
export class DataResiliencePostureModule {}
