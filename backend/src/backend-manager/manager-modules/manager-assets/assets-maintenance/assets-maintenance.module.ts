// RESPONSIBILITY: Autonomous sub-module NestJS registration for assets-maintenance (Rule 0A.2).
// FLOW: AssetsMaintenanceModule -> ManagerAssetsModule
import { Module } from '@nestjs/common';
import {
  ManagerAssetsMaintenanceCommandController,
  ManagerAssetsMaintenanceQueryController,
} from './maintenance-controllers/manager-assets-maintenance.controller.ts';
import { ManagerAssetsMaintenanceRepository } from './maintenance-repositories/manager-assets-maintenance.repository.ts';
import { ManagerAssetsMaintenanceService } from './maintenance-services/manager-assets-maintenance.service.ts';

@Module({
  controllers: [ManagerAssetsMaintenanceQueryController, ManagerAssetsMaintenanceCommandController],
  providers: [ManagerAssetsMaintenanceRepository, ManagerAssetsMaintenanceService],
  exports: [ManagerAssetsMaintenanceService],
})
export class AssetsMaintenanceModule {}
