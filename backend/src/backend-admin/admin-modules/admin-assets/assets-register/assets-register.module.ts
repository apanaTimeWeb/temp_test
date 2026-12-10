// RESPONSIBILITY: NestJS module wiring for assets-register: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> AssetsRegisterModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminAssetsRegisterQueryController } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-controllers/admin-assets-register-query.controller.js';
import { AdminAssetsRegisterCommandController } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-controllers/admin-assets-register-command.controller.js';
import { AdminAssetsRegisterRepository } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register.repository.js';
import { AdminAssetsRegisterService } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-services/admin-assets-register.service.js';

@Module({
  controllers: [AdminAssetsRegisterQueryController, AdminAssetsRegisterCommandController],
  providers: [AdminAssetsRegisterRepository, AdminAssetsRegisterService],
  exports: [AdminAssetsRegisterService],
})
export class AssetsRegisterModule {}
