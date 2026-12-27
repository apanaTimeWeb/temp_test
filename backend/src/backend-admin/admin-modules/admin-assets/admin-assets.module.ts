// RESPONSIBILITY: NestJS module wiring for admin-assets.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> AdminAssetsDomainModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AssetsMaintenanceModule } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/assets-maintenance.module.js';
import { AssetsRegisterModule } from '@/backend-admin/admin-modules/admin-assets/assets-register/assets-register.module.js';

@Module({
  imports: [AssetsMaintenanceModule, AssetsRegisterModule],
  exports: [AssetsMaintenanceModule, AssetsRegisterModule],
})
export class AdminAssetsDomainModule {}
