// RESPONSIBILITY: NestJS module wiring for read-only admin assets maintenance viewer.
// FLOW: AdminAssetsDomainModule -> AssetsMaintenanceModule -> controller/service/read-repository

import { Module } from '@nestjs/common';

import { AdminAssetsMaintenanceQueryController } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-controllers/admin-assets-maintenance-query.controller.js';
import { AdminAssetsMaintenanceReadRepository } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-repositories/admin-assets-maintenance-read.repository.js';
import { AdminAssetsMaintenanceService } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-services/admin-assets-maintenance.service.js';

@Module({
  controllers: [AdminAssetsMaintenanceQueryController],
  providers: [AdminAssetsMaintenanceReadRepository, AdminAssetsMaintenanceService],
  exports: [AdminAssetsMaintenanceService],
})
export class AssetsMaintenanceModule {}
