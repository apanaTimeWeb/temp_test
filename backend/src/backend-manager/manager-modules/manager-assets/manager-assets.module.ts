// RESPONSIBILITY: Pure aggregator NestJS module for manager-assets (Rule 0A.2 Domain Quarantine).
// FLOW: manager domain aggregator module -> ManagerAssetsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AssetsMaintenanceModule } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/assets-maintenance.module.js';
import { AssetsRegisterModule } from '@/backend-manager/manager-modules/manager-assets/assets-register/assets-register.module.js';

@Module({
  imports: [AssetsMaintenanceModule, AssetsRegisterModule],
  exports: [AssetsMaintenanceModule, AssetsRegisterModule],
})
export class ManagerAssetsModule {}
