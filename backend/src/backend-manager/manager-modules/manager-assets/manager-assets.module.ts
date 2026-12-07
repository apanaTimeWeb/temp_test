// RESPONSIBILITY: Pure aggregator NestJS module for manager-assets (Rule 0A.2 Domain Quarantine).
// FLOW: ManagerAssetsModule -> BackendManagerModule
import { Module } from '@nestjs/common';
import { AssetsMaintenanceModule } from './assets-maintenance/assets-maintenance.module.ts';
import { AssetsRegisterModule } from './assets-register/assets-register.module.ts';

@Module({
  imports: [AssetsMaintenanceModule, AssetsRegisterModule],
  exports: [AssetsMaintenanceModule, AssetsRegisterModule],
})
export class ManagerAssetsModule {}
