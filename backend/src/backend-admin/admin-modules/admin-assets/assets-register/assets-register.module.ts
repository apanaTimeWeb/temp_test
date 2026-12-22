// RESPONSIBILITY: NestJS module wiring for assets-register: registers controllers, services, and repository.
// FLOW: AdminAssetsDomainModule -> AssetsRegisterModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminAssetsRegisterCommandController } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-controllers/admin-assets-register-command.controller.js';
import { AdminAssetsRegisterQueryController } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-controllers/admin-assets-register-query.controller.js';
import { AdminAssetsRegisterRepository } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register.repository.js';
import { AdminAssetsRegisterCommandService } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-services/admin-assets-register-command.service.js';
import { AdminAssetsRegisterService } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-services/admin-assets-register.service.js';

@Module({
  controllers: [AdminAssetsRegisterQueryController, AdminAssetsRegisterCommandController],
  providers: [AdminAssetsRegisterRepository, AdminAssetsRegisterCommandService, AdminAssetsRegisterService],
  exports: [AdminAssetsRegisterService],
})
export class AssetsRegisterModule {}
