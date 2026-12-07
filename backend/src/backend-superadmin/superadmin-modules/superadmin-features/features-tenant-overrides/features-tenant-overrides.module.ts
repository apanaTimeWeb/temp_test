import { Module } from '@nestjs/common';
import { SuperadminFeaturesTenantOverridesController } from './tenant-overrides-controllers/superadmin-features-tenant-overrides.controller.ts';
import { SuperadminFeaturesTenantOverridesSearchRepository } from './tenant-overrides-repositories/superadmin-features-tenant-overrides-search.repository.ts';
import { SuperadminFeaturesTenantOverridesQueryService } from './tenant-overrides-services/superadmin-features-tenant-overrides-query.service.ts';

@Module({
  controllers: [SuperadminFeaturesTenantOverridesController],
  providers: [
    SuperadminFeaturesTenantOverridesSearchRepository,
    SuperadminFeaturesTenantOverridesQueryService,
  ],
  exports: [SuperadminFeaturesTenantOverridesQueryService],
})
export class FeaturesTenantOverridesModule {}
