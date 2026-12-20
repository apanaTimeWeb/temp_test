// RESPONSIBILITY: Autonomous sub-module NestJS registration for assets-maintenance (Rule 0A.2).
// FLOW: manager domain aggregator module -> AssetsMaintenanceModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerAssetsMaintenanceQueryController } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-controllers/manager-assets-maintenance-query.controller.js';
import { ManagerAssetsMaintenanceCommandController } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-controllers/manager-assets-maintenance-command.controller.js';
import { ManagerAssetsMaintenanceReadRepository } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance-read.repository.js';
import { ManagerAssetsMaintenanceRepository } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance.repository.js';
import { ManagerAssetsMaintenanceService } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-services/manager-assets-maintenance.service.js';

@Module({
  controllers: [ManagerAssetsMaintenanceQueryController, ManagerAssetsMaintenanceCommandController],
  providers: [ManagerAssetsMaintenanceReadRepository, ManagerAssetsMaintenanceRepository, ManagerAssetsMaintenanceService],
  exports: [ManagerAssetsMaintenanceService],
})
export class AssetsMaintenanceModule {}
