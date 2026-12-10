// RESPONSIBILITY: NestJS module wiring for features-tenant-overrides: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> FeaturesTenantOverridesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminFeaturesTenantOverridesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-controllers/superadmin-features-tenant-overrides-query.controller.js';
import { SuperadminFeaturesTenantOverridesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-controllers/superadmin-features-tenant-overrides-command.controller.js';
import { SuperadminFeaturesTenantOverridesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-repositories/superadmin-features-tenant-overrides-search.repository.js';
import { SuperadminFeaturesTenantOverridesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-services/superadmin-features-tenant-overrides-query.service.js';

@Module({
  controllers: [SuperadminFeaturesTenantOverridesQueryController, SuperadminFeaturesTenantOverridesCommandController],
  providers: [
    SuperadminFeaturesTenantOverridesSearchRepository,
    SuperadminFeaturesTenantOverridesQueryService,
  ],
  exports: [SuperadminFeaturesTenantOverridesQueryService],
})
export class FeaturesTenantOverridesModule {}
