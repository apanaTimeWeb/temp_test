// RESPONSIBILITY: NestJS module wiring for admin-assets.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> AdminAssetsDomainModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AssetsRegisterModule } from '@/backend-admin/admin-modules/admin-assets/assets-register/assets-register.module.js';

@Module({
  imports: [AssetsRegisterModule],
  exports: [AssetsRegisterModule],
})
export class AdminAssetsDomainModule {}
