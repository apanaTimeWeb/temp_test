import { Module } from '@nestjs/common';
import { SuperadminFeaturesTenantOverridesQueryController, SuperadminFeaturesTenantOverridesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-controllers/superadmin-features-tenant-overrides.controller.js';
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
